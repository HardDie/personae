# Personae — notes for agents and contributors

1. What it is
   1. PWA to track book and TV show characters.
   2. Static site on GitHub Pages; no backend.
   3. All data in IndexedDB on the device.

2. Docs
   1. Ideas: `docs/ideas.md`.
   2. Plan: `docs/roadmap.md`.
   3. ADRs: `docs/architecture/`.
   4. Use cases: `docs/use-cases/`.

3. Principles
   1. KISS: one module does one thing.
   2. Every domain module has unit tests.
   3. Domain code never imports UI or storage.
   4. UI never touches IndexedDB; it calls `storage/repo.ts`.
   5. Few dependencies.

4. Layout
   1. `src/domain/`: pure logic and types.
   2. `src/storage/`: Dexie schema, repo, persistence.
   3. `src/pwa/`: install and update helpers.
   4. `src/ui/`: Svelte components.
   5. `src/router.ts`: hash routes.
   6. `assets/icon.svg`: icon source.
   7. `src/fonts/`: Literata `woff2` files and their OFL license.
   8. `src/i18n/`: UI text; `en.ts` dictionary and `t()`.
   9. `src/sw.ts`: the service worker; own `tsconfig.sw.json`.

5. Commands
   1. `npm run dev`, `npm test`, `npm run check`, `npm run build`.
   2. `npm run icons` regenerates PNG icons; needs ImageMagick.
   3. `npm run e2e`: Playwright tests in `e2e/` against the build.
      1. Uses the installed Chrome (`channel: 'chrome'`).
      2. The `test` from `e2e/helpers.ts` fails on any page error.
      3. Extra browser profiles only via `newDevice()`; it closes them after the test.
      4. Own port 4174 and a fresh build every run; never reuse a running server.
      5. 4 workers locally, 2 in CI with 1 retry: real Chrome can hang on launch.
      6. Check new tests with `npx playwright test --repeat-each 5`.
      7. `e2e/a11y.spec.ts` runs axe on each main screen.
         1. A new screen gets an `audit()` call there.
         2. A disabled rule needs a reason in ADR 015.
      8. Service workers are blocked; `e2e/share.spec.ts` allows them.
   4. mise (`mise.toml`) pins Node and wraps the npm scripts as tasks.
      1. `mise run ci` runs check, unit and e2e tests; CI uses it.
      2. Add a new command as an npm script plus a mise task.

6. Rules
   1. Hash routing only; GitHub Pages has no SPA fallback.
   2. Base path comes from `BASE_PATH`; default `/personae/`.
   3. Every record has UUID `id`, `updatedAt`, optional `deletedAt`.
   4. Delete is soft: set `deletedAt`.
   5. Schema change: new Dexie version + upgrade + test.
   6. Commit messages carry no AI attribution lines.
   7. Pass `$state.raw` or `$state.snapshot` data to IndexedDB; proxies cannot be stored.
   8. UI text goes through `$t('key')`; never a literal in a component.
      1. New keys go to `src/i18n/en.ts` first.
      2. Counts use a plural message with `n`, not `n === 1`.
      3. Domain returns ids, codes and numbers, never sentences.
      4. Add the Russian text to `ru.ts` too; the type demands it.
      5. Russian text never declines a name; check it at 390 px.

7. Workflow for a roadmap phase
   1. Read `docs/roadmap.md`, `docs/ideas.md`, ADRs and use cases first.
   2. Before coding, list open questions for the author.
      1. Ask only what changes the result; propose a default for each.
      2. Stop and return the questions; wait for answers.
   3. Keep the phase small; split items that grow too big.
   4. Domain logic first, with unit tests; then storage; then UI.
   5. Every data change: Dexie version + upgrade in `src/domain/migrate.ts`.
      1. Bump the backup `schemaVersion` if the file shape changes.
      2. Old backups must still import.
      3. Add a row to `BACKUP_SCHEMA_OF_DB` in `src/domain/snapshot.ts`.
   6. Add or extend e2e tests for each new user flow.
   7. Run `npm run check`, `npm test`, `npm run e2e`; all must pass.
   8. Look at the screens: screenshots at 390 px, light and dark.
   9. Update docs in the same change.
      1. Roadmap: mark items ✅, note what was deferred.
      2. ADR for a new decision; edit an ADR for small drift.
      3. A use case per new user-visible behavior.
      4. Follow the short-line and append-only list rules.
   10. Bump `package.json` version: minor per phase, patch per fix.
   11. Do not commit; report the result and wait.
   12. Report: what changed, choices made, deferred items, test results.
   13. Stop every server or browser you started (preview, scripts) before reporting.
