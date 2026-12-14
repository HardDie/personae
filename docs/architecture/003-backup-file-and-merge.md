# 3. Backup file and merge

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. Data lives only on the device.
2. Users need backups and a way to move data between their phones.
3. There is no server; files travel via messengers or AirDrop.

## Considered options

1. **One JSON file with all records + merge by id**
   1. Won. Readable, small, needs no server.
2. **Zip archive**
   1. Lost for now. Needed only once photos exist.
3. **Cloud sync (Google Drive, Dropbox)**
   1. Lost. Parked by the author; needs OAuth setup.

## Decision

Use option 1.

1. File name: `personae-backup-YYYY-MM-DD.json`.
   1. Shared files end in `.txt` (`text/plain`); same JSON inside.
   2. Chrome on Android refuses to share `.json`: "Permission denied".
   3. Import accepts any file and checks its content.
   4. `schemaVersion` 10; v10 moves editions to the series ([025](025-series-editions.md)).
      1. v3 added the entry fields of [005](005-reading-flow-fields.md).
      2. v4 added `relations` ([008](008-relations.md)).
      3. v5 added universe `cardFields` ([009](009-card-fields-per-series.md)).
      4. v6 added work `status` ([013](013-reading-status.md)).
      5. v7 added entry `workNotes` ([021](021-notes-per-book.md)).
      6. v8: work `year`, `storyOrder`; universe `workOrder`.
      7. v9: work `log` ([024](024-book-notes.md)).
      8. v10: universe `editions`, work `editionIds`.
   5. v1–v9 files are upgraded on import (`src/domain/migrate.ts`, `backup.ts`).
2. Content: `app`, `schemaVersion`, `exportedAt`, `universes`, `works`, `entries`, `relations`.
3. Soft-deleted records are exported, so deletes travel too.
4. Import checks `app` and `schemaVersion`.
   1. A newer `schemaVersion` is refused: "update the app first".
5. Merge: per record by `id`; the newer `updatedAt` wins.
6. Replace: wipe all tables, then write the backup's records.
7. Send uses the Web Share API; save uses a browser download.
8. The file is built when Settings opens.
   1. iOS opens the share sheet only straight from a tap.
9. `lastBackupAt` is stored after a share or a save.
10. Reminder: changes not backed up for 14 days.
11. "Replace all" first keeps the current data as a copy.
    1. Settings can restore it; see [019](019-snapshot-before-upgrade.md).
12. Android: a file shared to Personae opens the import box.
    1. See [020](020-service-worker-share-target.md).
    2. iOS still goes through Files; Settings says so there.
13. Merge joins the edition lists of a series; see [025](025-series-editions.md).

## Consequences

### Positive

1. Works with any messenger, AirDrop, or e-mail.
2. Merge needs no conflict UI.
3. Android needs no Files step: share the file to Personae.

### Negative and risks

1. Last write wins per record; edits to one character on two phones keep only the newer one.
2. iOS cannot receive a shared file into the app; the user saves it to Files first.
3. "Save" marks a backup even if the user cancels the download dialog.

### Neutral

1. `settings` is not exported; it is device state.
