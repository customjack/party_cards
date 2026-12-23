# Code organization

Group modules by feature. Put an abstract class in the folder it describes, with specialized implementations one level below. Introduce a layer when implementations share behavior or need to satisfy the same contract. Keep pure transformations as functions and UI state in React components and hooks.

## Authority and transport

The game server runs in the host's browser. PeerJS handles connections. The signaling service has no game state.

```text
host UI   → PlayerActions → HostSession   → GameServer.executeLocal ┐
guest UI  → PlayerActions → ClientSession → PeerJS → channel.receive ┴→ CommandRegistry
                                                                           ↓
                                                            GameRoom → GameEngine → rules and phases
                                                                           ↓
                                                       projected snapshots for each seat
```

- `server/GameServer.ts` owns one room and its command registry. It binds remote channels to seats, delivers snapshots and exposes the local `admin` object. A transport calls `connect({ send, close })` once per channel, passes incoming data to the returned `receive` callback and calls `disconnect` on loss.
- `server/room/GameRoom.ts` owns room state, admission, roles and moderation. It delegates game decisions and image visibility to the engine. `SeatRegistry` maps private resume tokens to public seat IDs. The server binds a channel only after admission. A connection ID never determines a seat. The engine's `viewFor` builds the snapshot for that seat. Party Cards uses [PartyVisibility](../src/engines/cards/party/snapshots/PartyVisibility.ts) to filter decks, hands and submissions before cloning the snapshot. The same policy determines which submitted images a guest may request.
- The host selects an [engine definition](../src/engines/EngineRegistry.ts) when it creates the server. The server creates one engine for the room and installs its commands alongside the connection and profile commands. Settings updates cannot change the engine of an open room.
- `network/session.ts` exports the session API. `GameSession` owns subscriptions and the shared `player` actions. `PeerSession` handles PeerJS lifecycle. `HostSession` adapts connections to server channels and drives the clock. `ClientSession` manages reconnects, heartbeats and image requests.
- Use `session.player` to play from either side. Use `session.admin` for local host controls such as changing scores and stopping the game. Those operations have no built-in remote commands.

## Extending commands

Import the command API from `src/protocol/commands.ts`. The sender calls a definition's `create` method to build a plain message. The receiver looks up its own definition by type, validates the payload and supplies the caller from the room's channel binding. The same registry processes local and remote actions.

Choose the narrowest base that fits the operation.

- `Command<T>` can run before admission. Use it for connection setup and heartbeat messages.
- `PlayerCommand<T>` requires a connected seat, including spectators. Its `run` method receives the server-selected player.
- `GameplayCommand<T>` also requires game state. Return true from `play` to publish the changed state.
- `PartyCommand<T>` checks that the room runs a Party Cards engine and calls `apply` with its runtime. [ChooseWinner](../src/engines/cards/party/commands/ChooseWinner.ts) checks the phase, the caller's seat against the current judge and the selected submission. After awarding points it advances the phase. [JudgingPhase](../src/engines/cards/party/phases/JudgingPhase.ts) picks a random winner only if a winner is still missing.

Register Party Cards actions in `engines/cards/party/commands/partyCommands.ts`. Add convenient sender methods to `PlayerActions` in the same engine package.

To add a command shared by every engine, register its stateless definition in `protocol/commands/builtins.ts`. For a room-specific extension, create a fresh registry and pass it into the host. For example, given a shared `ReadyCommand` class that accepts a boolean payload, the host setup and player action would look like this.

```ts
const registry = createCommandRegistry().register(new ReadyCommand());
const host = new HostSession(profile, settings, packs, registry);

// A client that knows this message can send it through its own session.
session.sendCommand(new ReadyCommand().create(true));
```

Duplicate registrations throw. Unknown message types and invalid payloads are ignored. Clients cannot register handlers by sending a message. Host-installed code has access to authoritative state and must be trusted. There is no plugin sandbox or automatic code loading. [GameServer tests](../tests/server/GameServer.test.ts) exercise a custom command in two independent rooms without a browser or PeerJS.

## Building a game

```text
src/engines/
  GameEngine.ts                 room lifecycle, player hooks and optional clock
  EngineRegistry.ts             factories grouped by snapshot and resource types
  EngineConfig.ts               settings persistence and game validation contracts
  clock/GameClock.ts            deadlines, pause, resume and extensions
  phases/GamePhase.ts           entry, exit, advance and timeout hooks
  phases/PhaseManager.ts         transition order and phase deadlines
  cards/
    CardGameEngine.ts           packs, selections and image access
    Deck.ts, Hand.ts            operations on serializable card collections
    party/
      definition.ts             engine factory, config and commands
      PartyCardGameEngine.ts    stage progression and player visibility
      types/                    plain cards, reactions, scores, runtime and snapshots
      snapshots/                seat visibility and local turn queries
      packs/                    built-in packs and prompt and response pools
      phases/                   one class per gameplay phase
      rules/
        PartyCardRules.ts       per-engine rule composition
        dealing/                StageDealer and PartyDecks
        judges/strategies/      rotation, random and previous winner
        answers/                submissions and discards
        reactions/              eligibility, counts and scoring
        win/                    completion rules and target variants
      config/                   settings types, presets, migration and validation
```

[GameEngine](../src/engines/GameEngine.ts) takes a typed room state and a broadcast callback. An engine supplies `start`, `advancePhase` and `viewFor`. Pass a `GameClock` when the game uses deadlines. With no clock, ticks and timer controls have no effect. Snapshots contain plain data. Keep behavior, including rule instances and phase registries, on the host.

[PartyCardGameEngine](../src/engines/cards/party/PartyCardGameEngine.ts) accepts its configuration, rules and phase registry in the constructor. [partyPhases](../src/engines/cards/party/phases/partyPhases.ts) builds a fresh registry for each room. A phase returns its duration in seconds from `enter`, or leaves it undefined for an untimed phase. Its `advance` returns the next phase ID or `finished`. Override `onTimeout` when expiry should have a different outcome. The manager exits the old phase, enters the new one and updates the clock.

### Adding a mode

For a mode compatible with Party Cards snapshots and packs, use [partyGame](../src/engines/cards/party/definition.ts) as a factory example. Give the mode a unique config ID and storage key. Its defaults, create function and normalizer should produce settings with that engine ID. Register the definition and matching [presentation](../src/ui/engines/cardPresentations.ts) in the application before creating a session.

```ts
cardEngines.register(mode)
cardPresentations.register({
  ...partyPresentation,
  id: mode.config.id,
  SettingsForm: ModeSettingsForm,
})
const presets = new SettingsRepository(mode.config)
const session = new HostSession(profile, presets.all()[0], packs)
```

The current home screen creates Party Cards rooms. The presentation selects the settings form, lobby start threshold, phase views, page styles and advance labels. The engine validates settings and decides whether a game can start. Older presets without an engine ID use Party Cards. A client missing the room's mode shows an unsupported-mode message.

For a different runtime or resource format, define a new `RoomState<Settings, Runtime, Phase>` and an `EngineDefinition` for it. The [clockless puzzle test](../tests/engines/gameEngine.test.ts) runs a second engine through the same server with its own settings and command. The production PeerJS sessions, player actions and React screens still use Party Cards types. A different snapshot format needs corresponding transport and UI adapters.

### Party Cards rules

[PartyCardRules](../src/engines/cards/party/rules/PartyCardRules.ts) accepts independent replacements for stages, submissions, discards and reactions. Each engine gets its own instances. For example, a variant can change automatic submissions by overriding `SubmissionRules.autoSubmit` and passing `new PartyCardRules({ submissions: new VariantSubmissions() })` to its engine factory.

[StageDealer](../src/engines/cards/party/rules/dealing/StageDealer.ts) starts a stage from its round settings, players and packs. To continue a game, pass `{ previous, roundIndex }` as the fourth argument. The dealer carries forward scores, reaction totals and history, increments the cycle on wraparound and gives `PartyDecks` the previous hands. The prompt and response pools inherit pack merging and card identity from `CardPool`. The response pool also recognizes duplicate blanks. The editor and dealer use the same built-in judge selector table.

[PartyTurn](../src/engines/cards/party/snapshots/PartyTurn.ts) reads the snapshot on the client. It supplies the answering players, discard allowance, reaction eligibility and counts to the views. If a mode changes those rules, supply its matching client rules in the presentation's `turnFor` factory. Commands check the host's own state and rules on every request. No class instances travel over PeerJS.

`config/settings.ts` combines room, stage, hand, phase and reaction settings. `config/partyConfig.ts` connects the preset, normalizer and validator. The [win condition definitions](../src/engines/cards/party/rules/win/winCondition.ts) supply editor labels, initial targets and rule factories. The saved condition holds only a type and any target. `WinRule` defines completion, summary and description. `TargetRule` shares target handling across the round and score rules.

## Storage

Use `services/storage.ts` as the public entry point. Under `services/storage/repositories/`, `Repository<T>` combines cloned built-ins with saved items and gives imports fresh IDs before normalization. Each backend owns its write timing and checks built-in IDs before saving or removing.

- `packs/` contains `PackRepository` and pack normalization. Await `load()` before reading persisted packs. Migration clears legacy storage only after all IndexedDB writes commit.
- `settings/` contains `SettingsRepository`. The engine supplies the storage key, built-in preset and normalizer. Its local storage operations are synchronous.

`services/storage/` also contains the browser storage, IndexedDB and JSON file helpers. `services/images.ts` handles image compression and caching.

## UI and styles

`App.tsx` selects the screen and holds the active session. Under `src/ui/`, the editor, lobby, settings, profile and card controls each have their own directory.

- `game/GameView.tsx` keeps the header and dialogs mounted as phases change. Phase views live in `game/views/` and shared hooks live in `game/hooks/`. Scores, reactions and viewport fitting each have a feature folder.
- `layout/TopBar.tsx` and the in-game header each render a personal settings button. The provider keeps one dialog outside the scaled content across screen changes. `personal/PersonalSettings.tsx` stores device preferences locally. They never enter room settings or commands. `game/viewport/CinematicViewport.tsx` fits content without scaling the header or personal settings button.
- `game/reactions/ReactionPicker.tsx` uses a native dialog through a body portal to avoid clipping by card transforms and cinematic scaling.

`main.tsx` imports `styles/index.css` once. Look in `styles/base/` for shared layout, fields, dialogs and responsive rules. Other directories follow the UI features. For example, hand and judging sizes live in `styles/game/cards/`, and cinematic overrides live in `styles/game/viewport/`. The index establishes cascade order across features. Keep that order when moving rules.

## Verification

Run `npm test` for regression tests and `npm run build` for application and test type checking plus the production build. Vitest discovers tests under `tests/`. See [reconnect testing](reconnect-testing.md) for simulated transport coverage and physical-device checks.
