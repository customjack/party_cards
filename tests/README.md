# Tests

- `domain/`: rules, validation, scoring history, stages, and reactions.
- `network/`: authoritative host behavior, simulated connection recovery, and image transfer.
- `services/`: import compatibility, pack persistence/migration, and image packs.

Run all tests with `npm test`, or a group with `npx vitest run tests/network`.

Import production code from `src`; keep test fixtures/helpers in this tree. Vitest discovery is configured in `vitest.config.ts`, and `npm run build` also type-checks these tests through `tsconfig.tests.json`.
