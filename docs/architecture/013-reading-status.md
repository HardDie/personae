# 13. Reading status and the launch picker

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Readers keep many books and shows in the library.
2. Some are being read in parallel; others are done, paused or not started.
3. "Reading now" is one work per device ([004](004-series-works-editions.md)).
4. A reader with two books on the go opens the app on the wrong one.

## Considered options

1. **Status as a field on the work**
   1. Won. Travels in backups; merges like any field.
2. **Status as device state in `settings`**
   1. Lost. Lost between phones; not in backups.
3. **Status follows "reading now" by itself**
   1. Lost. The author wants status set by hand only.
4. **Ask on every resume from background**
   1. Lost. Too often; a resume continues the same session.
5. **Ask on a fresh launch into Home only**
   1. Won. Deep links and resumes keep their place.

## Decision

Use options 1 and 5.

1. A work has `status`: `reading`, `paused`, `finished` or `new`.
   1. Logic and labels: `src/domain/readingStatus.ts`.
   2. Set only on the book's screen: Reading / Paused / Finished / New.
   3. The Library shows it and filters by it; see 8.
2. Status never changes on its own.
   1. Making a work "reading now" keeps its status.
   2. A Finished or Paused work may stay "reading now".
3. New works: "I am reading it now" checked → `reading`, else `new`.
4. Launch picker: "What are you reading now?"
   1. Shown when the page loads on the Home route.
   2. Only with two or more live `reading` works.
   3. Lists those works; the current "reading now" first, then oldest first.
   4. A tap sets "reading now" and shows Home.
   5. "Open the library" leads to anything else.
   6. Any navigation dismisses it; it is not asked again until a reload.
   7. A deep link (e.g. `#/entry/…`) never asks.
   8. An empty library shows the welcome screen; nothing to ask.
   9. Code: `src/ui/App.svelte`, `src/ui/ReadingPicker.svelte`.
5. DB v7 upgrade (`src/domain/migrate.ts`, `src/storage/db.ts`).
   1. Missing status becomes `new`.
   2. Then, if no live work is `reading`, the current work becomes `reading`.
   3. Current: `readingNowWorkId`, else the oldest live work.
   4. `updatedAt` is kept.
6. Backup `schemaVersion` 6 adds work `status`.
   1. Older files: works read as `new` (`upgradeWork`).
   2. After such an import, the rule of 5.2 runs on this device.
   3. So a fresh phone restoring an old backup has one Reading work.
   4. A v6 file may hold no Reading work; it is left as is.
7. An unknown status value reads as `new`.
8. Library ([UC-46](../use-cases/library/uc-46-filter-library-by-status.md)).
   1. Each row shows its status after the type: "Book · Paused".
   2. Chips: All, then each status in use, with counts.
   3. Chips show only with two or more live works.
   4. A chip keeps the series groups; empty groups hide.
   5. The chosen chip stays even with no works, until changed.
   6. Kept in memory; a relaunch shows All.
   7. Status is still set only on the book's screen.

## Consequences

### Positive

1. Two parallel books are one tap apart on launch.
2. Status syncs between phones through backups.

### Negative and risks

1. A wrong status is never fixed by the app; the reader must change it.
2. An old backup merged into a phone with no Reading work marks the current one Reading.

### Neutral

1. "Reading now" stays per device.
2. The Library groups by series, not by status; chips filter.
