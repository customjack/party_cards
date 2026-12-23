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
- `server/room/GameRoom.ts` owns room state, admission, roles and moderation. It delegates game decisions and image visibility to the engine. `SeatRegistry` maps private resume tokens to public seat IDs. The server binds a channel only after admission. A connection ID never determines a seat. The engine's `viewFor` builds the snapshot for that seat. Party Cards uses [PartyVisibility](../src/games/party/engine/snapshots/PartyVisibility.ts) to filter decks, hands and submissions before cloning the snapshot. The same policy determines which submitted images a guest may request.
- The host selects a [game definition](../src/games/GameDefinition.ts) when it creates the server. The server creates one engine for the room and installs the game’s commands alongside the connection and profile commands. Settings updates cannot change the game of an open room.
- `network/session.ts` exports the session API. `GameSession` owns typed snapshot, status and error subscriptions. `PeerSession` handles PeerJS lifecycle. `HostSession` adapts connections to server channels and drives the clock. `ClientSession` manages reconnects, heartbeats and image requests.
- Each game supplies its own player actions. Party Cards uses `partyActions(session)` on either side. Use `session.admin` for local host controls such as changing scores and stopping the game. Those operations have no built-in remote commands.

## Extending commands

Import the command API from `src/protocol/commands.ts`. The sender calls a definition's `create` method to build a plain message. The receiver looks up its own definition by type, validates the payload and supplies the caller from the room's channel binding. The same registry processes local and remote actions.

Choose the narrowest base that fits the operation.

- `Command<T>` can run before admission. Use it for connection setup and heartbeat messages.
- `PlayerCommand<T>` requires a connected seat, including spectators. Its `run` method receives the server-selected player.
- `GameplayCommand<T>` also requires game state. Return true from `play` to publish the changed state.
- `PartyCommand<T>` checks that the room runs a Party Cards engine and calls `apply` with its runtime. [ChooseWinner](../src/games/party/commands/ChooseWinner.ts) checks the phase, the caller's seat against the current judge and the selected submission. After awarding points it advances the phase. [JudgingPhase](../src/games/party/engine/phases/JudgingPhase.ts) picks a random winner only if a winner is still missing.

Register Party Cards actions in `games/party/commands/partyCommands.ts`. Add convenient sender methods to `PlayerActions` in the same game package.

To add a command shared by every engine, register its stateless definition in `protocol/commands/builtins.ts`. For a room-specific extension, create a fresh registry and pass it into the host. For example, given a shared `ReadyCommand` class that accepts a boolean payload, the host setup and player action would look like this.

```ts
const registry = createCommandRegistry().register(new ReadyCommand());
const host = new HostSession(partyGame, profile, settings, packs, registry);

// A client that knows this message can send it through its own session.
session.sendCommand(new ReadyCommand().create(true));
```

Duplicate registrations throw. Unknown message types and invalid payloads are ignored. Clients cannot register handlers by sending a message. Host-installed code has access to authoritative state and must be trusted. There is no plugin sandbox or automatic code loading. [GameServer tests](../tests/server/GameServer.test.ts) exercise a custom command in two independent rooms without a browser or PeerJS.

## Games and engines

A game chooses the rules, resources, commands and interface that belong together. Its engine runs the match. Multiple games can use the same engine class. Shared engines live in `engines/`. Each plugin supplies or reuses a concrete engine. The shared classes have no dependency on individual games, React, browser storage or PeerJS.

```text
src/
  games/
    installed.ts              explicit list of trusted, built-in plugins
    GamePlugin.tsx            shared contract for a playable game
    GameDefinition.ts         game config, commands and engine factory
    GameConfig.ts             preset, storage key, normalization and validation
    party/
      plugin.tsx              public entry point for Party Cards
      resources/              starter pack and default expansions
      definition.ts           creates a PartyCardGameEngine for each room
      application.tsx         connects the definition to React and local storage
      config/                 presets, migration and validation
      commands/               messages, checks and player actions
      packs/                  built-in packs, imports and persistence
      snapshots/PartyTurn.ts  client queries for a projected turn
      styles/                 game-specific styles and responsive rules
      ui/                     game screens, editor, preferences and presentation
      engine/                 concrete engine and game mechanics
        PartyCardGameEngine.ts
        types/                cards, settings, scores, runtime and snapshot
        rules/                dealing, submissions, reactions, judges and scoring
        phases/               one class per gameplay phase
        packs/                prompt and response pools
        snapshots/            per-seat visibility
  engines/
    GameEngine.ts             room lifecycle, player hooks and optional clock
    clock/                    deadlines, pause, resume and extensions
    phases/                   phase registration, hooks and transitions
    cards/
      CardGameEngine.ts       resource selection and image access
      Deck.ts, Hand.ts        operations on serializable collections
  shared/
    Registry.ts               named entries shared by phase and game catalogs
  ui/
    application/              game catalog, typed view adapters and room lifecycle
    layout/                   shared top bar and game-provided settings action
    lobby/                    joining and profile controls
```

### How the app selects a game

[installed.ts](../src/games/installed.ts) registers built-in plugins in [GameCatalog](../src/ui/application/GameCatalog.tsx). The home screen offers a selector when several games are registered. Each [game plugin](../src/games/GamePlugin.tsx) supplies a title, a room component, a snapshot compatibility check and the resources required to host. It can add a provider, personal settings button, home artwork and editor. Hosting and editing call the game's loader. Guests use the host's projected state and do not open a local pack repository.

The host creates a [GameServer](../src/server/GameServer.ts) with the chosen definition and stamps its ID into `settings.gameId`. A guest connects with just a room code and profile. The first snapshot selects the local application. The client keeps that ID through reconnects. For older rooms the catalog reads `settings.engineId` or falls back to the configured legacy game when both IDs are absent. An unknown ID or incompatible snapshot displays a connection error. Messages carry data only. Each peer must have the relevant game installed.

[The Party Cards plugin](../src/games/party/plugin.tsx) binds its title and artwork to the card application factory. Its [definition](../src/games/party/definition.ts) supplies the concrete engine, rules, commands and config. The server can use that definition without loading React. Put built-in expansion files in [resources/default-expansions](../src/games/party/resources/default-expansions/README.md) inside the plugin.

### Reuse the card engine

For a second game using the same card format and editor, create independent defaults and choose a unique storage key. The following example reuses the built-in pack library and every screen except answering. Supply your own `QuickAnswer` component with the card screen props.

```ts
const defaults = structuredClone(defaultGameTemplate)
defaults.gameId = "quick"
defaults.rounds[0].handSize = 6

const config = createPartyConfig(defaults, "quick-settings-v1")
const definition = createPartyGame(config)
const quick = createCardApplication({
  definition,
  title: "Quick Play",
  views: {
    phases: {
      answering: {
        View: QuickAnswer,
        className: "game-page cards-game-page",
        header: "game",
        advanceLabel: "Reveal answers now",
      },
    },
  },
})
games.register(quick)
```

The [card variant test](../tests/ui/partyApplication.test.tsx) exercises this setup. [createPartyGame](../src/games/party/definition.ts) also accepts a rules factory. The engine and the client presentation construct separate rule objects from that factory. [createCardApplication](../src/games/party/application.tsx) supports a custom settings form, lobby start threshold, turn queries and individual phase overrides. The default card interface shares packs and device preferences between variants.

The lobby and preset editor share a [typed settings menu](../src/games/party/ui/settings/sections.ts). A variant can pass `views.ruleSections` to `createCardApplication`. Spread `defaultRuleSections` and override either the `room` or `stage` array to reorder, add or replace panels. Each entry has a stable unique ID within its list, a label and a React panel. Room entries also supply an icon. Reserve the `stage/` prefix for generated stage links. Mark lobby-only entries with `requiresRoomPacks` and keep at least one room and one stage entry available in the editor. Panels edit the existing settings through typed callbacks. Menu state stays local to the browser.

### Supply an unrelated runtime

1. Define `RoomState<Settings, Runtime, Phase>` and implement [GameEngine](../src/engines/GameEngine.ts). Supply `start`, `advancePhase` and `viewFor`. Keep snapshots serializable. Pass a clock only if the game needs deadlines.
2. Create a [GameDefinition](../src/games/GameDefinition.ts) with a config, commands and `createEngine`. The factory receives the initial lobby, resources and broadcast callback. Use `never` for a game without resources.
3. Call `defineGamePlugin` with the definition, title, loader, resource accessor, compatibility check and React room component. The component receives the typed snapshot, local controls, connection state and leave callback. It can render its own lobby and gameplay. Export the plugin from its game folder and register it in `src/games/installed.ts`.

The [clockless puzzle](../tests/fixtures/puzzle.ts) and [catalog tests](../tests/ui/gameCatalog.test.tsx) demonstrate two configurations and different views over one engine. Only Party Cards ships in the production catalog.

### Party Cards mechanics

[PartyCardGameEngine](../src/games/party/engine/PartyCardGameEngine.ts) accepts a start policy, rules and a phase registry. [partyPhases](../src/games/party/engine/phases/partyPhases.ts) creates a registry per room. A phase returns its duration in seconds from `enter` or leaves it undefined for an untimed phase. Its `advance` returns the next phase ID or `finished`. Override `onTimeout` when expiry should have a different outcome.

[PartyCardRules](../src/games/party/engine/rules/PartyCardRules.ts) accepts independent replacements for stages, submissions, discards and reactions. Each engine gets its own instances. For example, a variant can change automatic submissions by overriding `SubmissionRules.autoSubmit` and passing `new PartyCardRules({ submissions: new VariantSubmissions() })` to its engine factory.

[StageDealer](../src/games/party/engine/rules/dealing/StageDealer.ts) starts a stage from its round settings, players and packs. To continue a game, pass `{ previous, roundIndex }` as the fourth argument. The dealer carries forward scores, reaction totals and history, increments the cycle on wraparound and gives `PartyDecks` the previous hands. The prompt and response pools inherit pack merging and card identity from `CardPool`. The response pool also recognizes duplicate blanks. The editor and dealer use the same built-in judge selector table.

[PartyTurn](../src/games/party/snapshots/PartyTurn.ts) reads the snapshot on the client. It supplies the answering players, discard allowance, reaction eligibility and counts to the views. Commands check the host's own state and rules on every request. No class instances travel over PeerJS.

`games/party/engine/types/settings.ts` combines room, stage, hand, phase and reaction settings. `games/party/config/partyConfig.ts` connects the preset, normalizer and validator. The [win condition definitions](../src/games/party/engine/rules/win/winCondition.ts) supply editor labels, initial targets and rule factories. The saved condition holds only a type and any target. `WinRule` defines completion, summary and description. `TargetRule` shares target handling across the round and score rules.

## Storage

Use `services/storage.ts` as the public entry point. Under `services/storage/repositories/`, `Repository<T>` combines cloned built-ins with saved items and gives imports fresh IDs before normalization. Each backend owns its write timing and checks built-in IDs before saving or removing.

- `games/party/packs/` contains `PackRepository` and pack normalization. Await `load()` before reading persisted packs. Migration clears legacy storage only after all IndexedDB writes commit.
- `settings/` contains `SettingsRepository`. The game supplies the storage key, built-in preset and normalizer. Its local storage operations are synchronous.

`services/storage/` also contains the browser storage, IndexedDB and JSON file helpers. `services/images.ts` handles image compression and caching.

## UI and styles

`App.tsx` selects the screen and holds the active session. The shared app renders the selected game’s frame. The following paths are relative to `src/games/party/ui/` except for the shared top bar.

- `game/GameView.tsx` keeps the header and dialogs mounted as phases change. Phase views live in `game/views/` and shared hooks live in `game/hooks/`. Scores, reactions and viewport fitting each have a feature folder.
- `src/ui/layout/TopBar.tsx` and the in-game header each render a personal settings button. The provider keeps one dialog outside the scaled content across screen changes. `personal/PersonalSettings.tsx` stores device preferences locally. They never enter room settings or commands. `game/viewport/CinematicViewport.tsx` fits content without scaling the header or personal settings button.
- [The theme catalog](../src/games/party/ui/personal/themes/catalog.ts) supplies the personal theme choices. The picker and the background share the same [landscapes](../src/games/party/ui/personal/themes/Landscape.tsx) and [palettes](../src/games/party/styles/themes/palettes.css). Light uses the original styles. The provider applies other palettes to the document while the game is mounted, including its dialogs. Background effects respect both the local motion switch and the device’s reduced-motion preference.
- `game/reactions/ReactionPicker.tsx` uses a native dialog through a body portal to avoid clipping by card transforms and cinematic scaling.

`main.tsx` imports `src/styles/index.css` for the shared shell, profile, join flow and common controls. The card application imports `games/party/styles/index.css?inline` and mounts the stylesheet with its React provider. Leaving that game removes its styles. Within the plugin, hand and judging sizes live in `styles/game/cards/` and cinematic overrides live in `styles/game/viewport/`. Keep the local import order when moving rules.

## Verification

Run `npm test` for regression tests and `npm run build` for application and test type checking plus the production build. Vitest discovers tests under `tests/`. See [reconnect testing](reconnect-testing.md) for simulated transport coverage and physical-device checks.
