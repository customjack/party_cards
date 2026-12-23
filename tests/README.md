# Tests

- `ui/` covers catalog selection, guest compatibility, card game variants and viewport sizing.
- `games/engines/` covers clockless hosting, phase transitions, clocks, decks and hands. The `cards/party/` tests cover judge selection, rules, scoring history, stages and reactions.
- `games/party/` covers game configuration validation and the client's projected turn.
- `server/` covers admission, command validation, authority and room-specific extensions without a network.
- `fixtures/puzzle.ts` supplies a clockless game used across engine, network and UI tests.
- `network/` covers host integration, simulated connection recovery and image transfer.
- `services/` covers import compatibility, pack persistence, migration and image packs.

Run all tests with `npm test`, or a group with `npx vitest run tests/network`.

Import production code from `src` and keep test fixtures/helpers in this tree. Vitest discovery is configured in `vitest.config.ts`, and `npm run build` also type-checks these tests through `tsconfig.tests.json`.
