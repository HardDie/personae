# 5. Reading-flow fields and quick notes

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. Readers add facts while reading; it must take seconds.
2. Facts need a place: page, chapter or episode.
3. Some facts fit fixed fields: status, gender, age.
4. Phase 4 shows kinship by gender; gender must be a fixed value.
5. Phase 3b sorts and filters by status, tags and first seen.

## Considered options

1. **Fields on the entry + a list of quick notes on the entry**
   1. Won. No new table; merge and backup stay per entry.
2. **Quick notes appended to the Notes text**
   1. Lost. Places cannot be sorted or shown apart.
3. **Quick notes as a separate table**
   1. Lost. More merge cases; the card is the only reader.

## Decision

Use option 1.

1. New entry fields, filled for every kind:
   1. `gender`: `female`, `male`, `unknown`.
   2. `status`: `alive`, `dead`, `unknown`.
   3. `race`, `age`, `occupation`, `location`: free text.
   4. `tags`: free-form strings, unique ignoring case.
   5. `log`: quick notes, oldest first.
   6. `firstSeen`: optional `{ workId, place? }`.
2. The card shows the fixed fields for characters only.
3. A quick note: `id`, `text`, optional `workId`, optional `place`, `createdAt`.
   1. `place` is free text: "p. 212", "ch. 5", "S2E3".
   2. `workId` is the work being read, when it is in the same series.
   3. Clearing a note's text removes it.
4. The last place is device state per work.
   1. Setting key `lastPlace:<workId>`.
   2. Not in backups, like `readingNowWorkId`.
5. A new character from Home gets `firstSeen`.
   1. Work: the work being read.
   2. Place: the last place of that work.
6. Race and tags suggest values used in the series (`<datalist>`).
7. The existing `notes` text stays as long notes.
8. Dexie v4 and backup `schemaVersion` 3.
   1. `upgradeEntry` fills missing fields with empty values.
   2. `updatedAt` is not changed by the upgrade.
9. Each series picks which of these fields the card shows.
   1. See [009](009-card-fields-per-series.md).

## Consequences

### Positive

1. No new table; import and merge need no change.
2. Old backups import through the same upgrade.

### Negative and risks

1. Last write wins per entry.
   1. Notes added to one character on two phones keep only the newer set.
2. `place` is text; sorting by it needs a parsed number (Phase 3b).

### Neutral

1. Places and groups as linked entries wait for Phase 5.
