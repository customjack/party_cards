# Code organization

## UI

`App.tsx` selects the application screen. Components own presentation and local interaction state; game rules belong in `domain`, not in UI components.

- `components/Editor.tsx` selects the pack or rules editor. `components/editor/` contains pack editing, card editing, saved-rule editing, and editor actions.
- `components/GameView.tsx` routes game phases to `game/AnsweringView`, `JudgingView`, and `GameResultsView`. Hand selection belongs to AnsweringView; winner selection and reaction menus belong to JudgingView. The shared shell keeps the header and its open dialogs mounted across phases. Shared hooks provide card-size preferences, server-adjusted countdowns, and common game-screen context.
- `components/game/` also owns the header, black-card rendering, player progress, leaderboard, and reaction breakdown.
- `components/Lobby.tsx` owns the room lobby. Join/profile forms live in `components/lobby/`.
- `components/SettingsForm.tsx` owns game-wide configuration. `components/settings/StageForm.tsx` owns stage settings, and `Fields.tsx` owns reusable controls and unfinished number-entry state.

Use small React components and hooks for UI responsibilities. Classes are reserved for objects with lifetimes or owned mutable state; pure transformations remain functions.

## Network and recovery

`network/session.ts` is the stable public entry point, re-exporting the dedicated session implementations.

- `GameSession` owns subscriptions and the shared session contract.
- `HostSession` owns authoritative room state and coordinates game progression and incoming commands with the domain engine.
- `ClientSession` owns the remote connection, reconnect lifecycle, wake listeners, heartbeat checks, and pending image requests.
- `SeatRegistry` owns the private recovery-token-to-seat mapping, including revocation during host reassignment.
- `identity.ts` owns room/connection identifiers and browser persistence of recovery tokens.
- `projectSnapshot` creates client-safe state views and removes private hands/deck contents. Never send raw host state to a player.

Keep transport connection IDs, public seat IDs, and private recovery tokens distinct. Replacing a connection must not replace the seat's game state. Preserve the regression tests when changing recovery or command routing.

## Domain and storage

`domain/` contains game rules, scoring, stage progression, validation, and shared data types.

`services/storage.ts` remains the public persistence API. Its implementations live under `services/storage/`:

- `PackRepository` owns asynchronous pack persistence and migration to IndexedDB.
- `SettingsRepository` owns saved game settings.
- Pack/settings normalizers own validation and compatibility defaults for imported/older data.
- Browser storage helpers and JSON file import/export have separate modules.

`services/database.ts` owns IndexedDB operations; `services/images.ts` owns image compression and caching.

## Styles

`main.tsx` imports `styles/index.css` once. The index imports smaller CSS files covering foundation, home/lobby, forms, game cards, reactions, host controls, scores, images, previews, and card sizing.

Import order is deliberate: this refactor retains the original cascade, including later responsive and feature overrides. Put new rules beside their feature and check specificity before reordering imports. Some shared responsive rules remain grouped to preserve existing behavior.

## Tests

All tests live in `tests/`, grouped by domain, network, and services. `vitest.config.ts` discovers only tests in that tree. `tsconfig.tests.json` keeps test code type-checked during `npm run build`, even though tests no longer live under `src`.

- `npm test`: all regression tests.
- `npm run build`: application/test type checking and production build.
- `docs/reconnect-testing.md`: recovery coverage and physical-device verification.

Tests should exercise observable behavior through public APIs. Keep simulated transport tests for deterministic failure/race coverage; use physical devices to verify browser suspension and real WebRTC behavior.

## Personal display settings

`components/personal/PersonalSettings.tsx` owns local display preferences and the personal settings dialog. It is mounted once in `main.tsx`; these preferences never enter room settings or network commands. Card sizing retains its existing storage key. Cinematic mode is off by default and is saved on the device.

`game/CinematicViewport.tsx` observes the viewport and content dimensions, then uniformly fits the lobby/game content without cropping. `viewportFit.ts` contains the tested sizing calculation. The game header and personal settings button stay outside the scaled content. Cinematic layout overrides live in `styles/personal-and-cinematic.css`; dialogs can still scroll on constrained screens, while the main game fits into one viewport.

`game/ReactionPicker.tsx` renders a native modal dialog through a body portal. It is independent of card position, card transforms, and cinematic scaling. Preserve that separation when changing reaction controls so menus cannot be clipped by cards at viewport edges.
