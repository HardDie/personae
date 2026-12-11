# 19. Snapshot before a database upgrade or "Replace all"

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Data lives only on the device ([002](002-local-storage-model.md)).
2. A new app version may upgrade the database on launch.
   1. Dexie runs the upgrade inside `open()`.
   2. A thrown error aborts it; IndexedDB keeps the old database.
   3. An upgrade that "succeeds" with wrong logic can still spoil data.
3. "Replace all" import wipes the data ([003](003-backup-file-and-merge.md)).
   1. A wrong file there loses everything made since.
4. The reader may have no recent backup file.

## Considered options

1. **Copy inside the Dexie upgrade step**
   1. Lost. The step sees one transaction on `personae` only.
   2. Writing another database there risks an early commit.
2. **Read the old database raw before Dexie opens it**
   1. Won. `indexedDB.open(name)` with no version runs no upgrade.
   2. Its `version / 10` is the Dexie version on disk.
3. **Store the copy in localStorage**
   1. Lost. About 5 MB, strings only; photos will come later.
4. **Store the copy in its own IndexedDB database**
   1. Won. Large quota; survives whatever happens to `personae`.
5. **Keep several copies**
   1. Lost. The author wants the latest only; less space, less UI.

## Decision

Use options 2 and 4.

1. Database `personae-snapshots`, table `snapshots`, one row `latest`.
   1. Code: `src/storage/snapshot.ts`; logic in `src/domain/snapshot.ts`.
   2. A new copy replaces the old one.
   3. Nothing deletes it otherwise.
2. A row: `reason`, `takenAt`, `fromDbVersion`, `appVersion`, `text`.
   1. `reason`: `update` or `import`.
   2. `text` is a backup file ([003](003-backup-file-and-merge.md)).
   3. Its `schemaVersion` matches the old database version.
   4. Table `BACKUP_SCHEMA_OF_DB` maps them; a test checks the newest row.
   5. Import then upgrades it like any old file.
3. Copy before an upgrade: `repo.open()` in `src/storage/repo.ts`.
   1. Opens `personae` raw, with no version.
   2. No database yet: the open is aborted, so none is made.
   3. Installed version lower than the app's: copy, then `db.open()`.
   4. Same or newer version: no copy.
   5. A failed copy is logged; the app still opens.
4. Nothing may read the database before `repo.open()`.
   1. Dexie opens on first use and would upgrade first.
   2. The backup reminder now waits until the app is ready.
5. Copy before "Replace all": `importReplace(…, copyFirst)`.
   1. The current data becomes the latest copy, reason `import`.
   2. A failed copy fails the import; nothing is replaced.
   3. Merge imports take no copy.
6. Restore: Settings section, shown only when a copy exists.
   1. Title by reason: "Copy before update" or "Copy before import".
   2. Text: date, app version or import, number of characters.
   3. "Save as file": `personae-before-<reason>-YYYY-MM-DD.json`.
   4. "Restore": confirm, then "Replace all" with the copy.
   5. Restore takes no new copy; the copy being restored stays.
   6. So a second Restore gives the same data again.
   7. Hidden 30 days after `takenAt`; the copy stays stored.
      1. `SNAPSHOT_DAYS` and `snapshotShown()` in `src/domain/snapshot.ts`.
      2. The error screen of item 7 still offers it, at any age.
7. The database fails to open after a copy was taken.
   1. The error screen offers "Save as file" for the copy.
8. Only data tables are copied; `settings` is device state, as in backups.

## Consequences

### Positive

1. A bad upgrade or a wrong "Replace all" can be undone in two taps.
2. Restore reuses the import path and its upgrades.
3. No Dexie or backup version change.

### Negative and risks

1. The copy doubles the space the data takes.
2. Changes made after the copy are lost on Restore.
3. A copy before import replaces an older copy before update.
4. Every new Dexie version needs a row in `BACKUP_SCHEMA_OF_DB`.
5. After 30 days Settings cannot restore the copy; only the error screen can.

### Neutral

1. The first real use comes with the next data upgrade (v8).
2. Tests build an old v6 database by hand.
