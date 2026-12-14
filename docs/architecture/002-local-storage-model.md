# 2. Local storage and data model

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. Data lives only on the device.
2. Data must survive a browser cache cleanup.
3. Later: export, import and merge between devices.
4. One book now; many books, shows and translations later.

## Considered options

1. **IndexedDB via Dexie**
   1. Won. Large quota, structured, indexed, small wrapper.
2. **localStorage**
   1. Lost. Small quota, strings only, sync API.
3. **Raw IndexedDB**
   1. Lost. Verbose; easy to get transactions wrong.

## Decision

Use option 1.

1. Database `personae`, version 11.
2. Tables: `universes`, `works`, `entries`, `relations`, `settings`.
3. Every record: UUID `id`, `createdAt`, `updatedAt`, optional `deletedAt`.
4. Delete is soft; it sets `deletedAt`.
5. An entry has a `kind`; see [011](011-entry-kinds-and-links.md).
6. Names are a list: `main` or `alias`, optional edition scope.
7. First launch starts with an empty library; see [010](010-no-default-book.md).
   1. Older data may hold IDs `default-universe`, `default-work`.
   2. They are plain IDs now; nothing creates them.
8. The app calls `navigator.storage.persist()` on every launch.
9. Only `src/storage/repo.ts` reads and writes the database.
10. `settings` is a key-value table for app state, e.g. `lastBackupAt`.
11. v3 upgrade: works get `editions: []`; entries get `workIds`.
    1. Old entries link to every live work of their universe.
    2. `updatedAt` is not changed by the upgrade.
    3. Upgrade logic lives in `src/domain/migrate.ts`; backups reuse it.
12. Series, works and editions: see [004](004-series-works-editions.md).
13. v4 upgrade: entries get structured fields, tags and quick notes.
    1. Details: see [005](005-reading-flow-fields.md).
14. v5 adds the `relations` table; no data upgrade.
    1. Details: see [008](008-relations.md).
15. v6 upgrade: universes get `cardFields`.
    1. Details: see [009](009-card-fields-per-series.md).
16. Trash and merge of duplicates: see [012](012-trash-and-merge.md).
    1. Entries get an optional `mergedIntoId`; no Dexie version.
17. v7 upgrade: works get a reading `status`.
    1. Details: see [013](013-reading-status.md).
18. Database `personae-snapshots` keeps one copy of the data.
    1. Taken before an upgrade or a "Replace all".
    2. Details: see [019](019-snapshot-before-upgrade.md).
19. v11 upgrade: editions move from works to their series.
    1. Details: see [025](025-series-editions.md).

## Consequences

### Positive

1. Merge by `id` + newest `updatedAt` needs no schema change.
2. Undo and trash reuse soft delete.
3. Adding books needs no migration; the universe already exists.

### Negative and risks

1. Users can still wipe data via "Clear site data".
2. Soft-deleted rows stay forever; Trash only hides them after 30 days.

### Neutral

1. Schema changes need a new Dexie version and upgrade step.
