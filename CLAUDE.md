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

5. Commands
   1. `npm run dev`, `npm test`, `npm run check`, `npm run build`.
   2. `npm run icons` regenerates PNG icons; needs ImageMagick.

6. Rules
   1. Hash routing only; GitHub Pages has no SPA fallback.
   2. Base path comes from `BASE_PATH`; default `/personae/`.
   3. Every record has UUID `id`, `updatedAt`, optional `deletedAt`.
   4. Delete is soft: set `deletedAt`.
   5. Schema change: new Dexie version + upgrade + test.
   6. Commit messages carry no AI attribution lines.
   7. Pass `$state.raw` or `$state.snapshot` data to IndexedDB; proxies cannot be stored.
