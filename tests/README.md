# Tests

- `ui/` covers viewport sizing for the game screen.
- `engines/` covers clockless hosting, phase transitions, clocks, decks and hands. The `party/` tests cover rules, validation, scoring history, stages and reactions.
- `server/` covers admission, command validation, authority and room-specific extensions without a network.
- `network/` covers host integration, simulated connection recovery and image transfer.
- `services/` covers import compatibility, pack persistence, migration and image packs.

Run all tests with `npm test`, or a group with `npx vitest run tests/network`.

Import production code from `src` and keep test fixtures/helpers in this tree. Vitest discovery is configured in `vitest.config.ts`, and `npm run build` also type-checks these tests through `tsconfig.tests.json`.
