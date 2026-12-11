# 10. No default book

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. First launch created "My library" with one book "My book".
2. Most readers renamed it at once, or never noticed it could be renamed.
3. Deleting the last work recreated "My book".
4. The fixed IDs let two fresh phones merge into one library.

## Considered options

1. **Keep the default book**
   1. Lost. A placeholder title the reader has to find and fix.
2. **Empty library; ask for the first book**
   1. Won. The first title is real; no hidden rename step.

## Decision

Use option 2.

1. The app creates no universe or work on its own.
2. Empty library: Home shows a welcome screen.
   1. One button opens the library with the add form open.
   2. A link opens Settings to restore a backup.
   3. No search field and no bottom bar.
3. The first work added opens Home at once.
4. Deleting the last work leaves the library empty.
5. `ensureLibrary` and `src/domain/defaults.ts` are removed.
6. Old data keeps `default-universe` / `default-work` as plain IDs.

## Consequences

### Positive

1. No placeholder data.
2. Less code at startup.

### Negative and risks

1. Two fresh devices no longer share a book ID.
   1. Merging backups gives two separate series.
   2. Restore the backup on the new device first, then add characters.
2. One extra step on first launch.

### Neutral

1. Libraries made before this change still hold "My book".
