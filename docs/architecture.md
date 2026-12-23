# Code organization

Group modules by feature. Put an abstract class in the folder it describes, with specialized implementations one level below. Introduce a layer when implementations share behavior or need to satisfy the same contract. Keep pure transformations as functions and UI state in React components and hooks.

## Authority and transport

The game server runs in the host's browser. PeerJS handles connections. The signaling service has no game state.

```text
host UI   → PlayerActions → HostSession   → GameServer.executeLocal ┐
guest UI  → PlayerActions → ClientSession → PeerJS → channel.receive ┴→ CommandRegistry
                                                                           ↓
                                                            GameRoom, GameFlow, domain rules
                                                                           ↓
                                                       projected snapshots for each seat
```

- `server/GameServer.ts` owns one room and its command registry. It binds remote channels to seats, delivers snapshots and exposes the local `admin` object. A transport calls `connect({ send, close })` once per channel, passes incoming data to the returned `receive` callback and calls `disconnect` on loss.
- `server/room/GameRoom.ts` owns room state, admission, roles, moderation and image visibility. `SeatRegistry` maps private resume tokens to public seat IDs. The server binds a channel only after admission. A connection ID never determines a seat. `projectSnapshot` removes decks and other players' hands before delivery.
- `server/GameFlow.ts` starts games, advances phases and stages, and manages deadlines. The transport drives `server.tick()`. Timer expiry and manual advancement share the same transition logic.
- `network/session.ts` exports the session API. `GameSession` owns subscriptions and the shared `player` actions. `PeerSession` handles PeerJS lifecycle. `HostSession` adapts connections to server channels and drives the clock. `ClientSession` manages reconnects, heartbeats and image requests.
- Use `session.player` to play from either side. Use `session.admin` for local host controls such as changing scores and stopping the game. Those operations have no built-in remote commands.

## Extending commands

Import the command API from `src/protocol/commands.ts`. The sender calls a definition's `create` method to build a plain message. The receiver looks up its own definition by type, validates the payload and supplies the caller from the room's channel binding. The same registry processes local and remote actions.

Choose the narrowest base that fits the operation.

- `Command<T>` can run before admission. Use it for connection setup and heartbeat messages.
- `PlayerCommand<T>` requires a connected seat, including spectators. Its `run` method receives the server-selected player.
- `GameplayCommand<T>` also requires game state. Its `play` method checks phase, role and action-specific rules. Return true to publish the changed state. See [ChooseWinner](../src/protocol/commands/player/gameplay/ChooseWinner.ts) for a judge-only example.

To add a built-in, register its stateless definition in `protocol/commands/builtins.ts`. For a room-specific extension, create a fresh registry and pass it into the host. For example, given a shared `ReadyCommand` class that accepts a boolean payload, the host setup and player action would look like this.

```ts
const registry = createCommandRegistry().register(new ReadyCommand());
const host = new HostSession(profile, settings, packs, registry);

// A client that knows this message can send it through its own session.
session.sendCommand(new ReadyCommand().create(true));
```

Duplicate registrations throw. Unknown message types and invalid payloads are ignored. Clients cannot register handlers by sending a message. Host-installed code has access to authoritative state and must be trusted. There is no plugin sandbox or automatic code loading. [GameServer tests](../tests/server/GameServer.test.ts) exercise a custom command in two independent rooms without a browser or PeerJS.

## Game rules

The party game owns its rules, runtime types and configuration in `engines/cards/party/`. Shared room types live in `engines/state.ts` and player types in `shared/players.ts`.

`engines/cards/party/winCondition.ts` exposes `createWinRule(settings)`. The factory translates saved settings into behavior. Store the plain settings in snapshots and create rule objects locally.

- `rules/win/WinRule.ts` defines completion, a lobby summary and an in-game description.
- `AllStagesRule` checks the last hand of the last stage.
- `targets/TargetRule` shares target storage and summary formatting between `RoundCountRule` and `ScoreTargetRule`.

When adding a condition, update the `WinCondition` union, factory, settings form, normalization, validation and tests. The factory currently selects built-in rules. There is no runtime plugin loader.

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
