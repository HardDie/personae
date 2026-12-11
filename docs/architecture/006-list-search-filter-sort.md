# 6. List search, filters and sort

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. Translations spell names differently: "Tyrion", "Тирион".
2. Readers mistype names on a phone keyboard.
3. Series grow to hundreds of characters.
4. Everything runs on the device; lists are small enough for memory.

## Considered options

1. **Own small modules: transliteration skeleton + edit distance**
   1. Won. No dependency; rules fit Russian and English.
2. **A fuzzy search library (Fuse.js, MiniSearch)**
   1. Lost. Extra size; no Cyrillic ↔ Latin folding.
3. **Dexie indexes for sort and filter**
   1. Lost. Needs schema changes; in-memory is fast enough.

## Decision

Use options 1 and in-memory filtering.

1. Search matches names only.
2. Ranking, best first:
   1. Exact, prefix, word prefix, substring of the normalized name.
   2. Transliteration: skeletons equal or prefix.
   3. Fuzzy: skeletons within the allowed typos.
3. Skeleton (`src/domain/translit.ts`):
   1. Normalize, then Cyrillic → Latin.
   2. Fold: dzh/dj → j, kh → h, ph → f, ck/q → k, x → ks.
   3. Fold: tz/cz → ts, sch → sh, w → v, j/y → i.
   4. Collapse double letters.
4. Fuzzy (`src/domain/fuzzy.ts`):
   1. Edit distance with adjacent swaps.
   2. Allowed typos: 0 below 4 letters, 1 from 4, 2 from 8.
   3. Compared with each word and with the word's beginning.
5. Only an exact match hides "Add".
6. Filter: one tag, one work, one status; set parts combine.
   1. Kept in memory: it survives navigation, not a relaunch.
7. Sort: name, recently added, recently viewed, first seen.
   1. Stored per device in `settings` as `listSort`.
   2. A typed search orders by match quality instead.
   3. First seen: work order, then numbers in the place.
8. Recently viewed: `settings` key `recentlyViewed`.
   1. Up to 50 `{ id, at }`, newest first; device state.
   2. Home shows the last 5 live ones of the series.
9. Hidden card fields leave the list ([009](009-card-fields-per-series.md)).
   1. No tag filter without Tags; no status filter without Status.
   2. A filter part on a hidden field is dropped.
   3. No "First seen" sort without First seen; the list sorts by name.
   4. The stored sort is kept; it applies again when the field returns.
10. Kind tabs: see [011](011-entry-kinds-and-links.md).
    1. Filters and sort apply inside the open tab.
    2. A typed search ignores the tab.
11. Home list controls take two rows.
    1. Row 1: the sort select and "Filter".
    2. Row 2: "Add many" and "Graph" links, on the right.
    3. One row clipped long sort words at 390 px, Russian and English.
    4. An e2e test checks every option fits, in both languages.

## Consequences

### Positive

1. "Джон" finds "Jon"; "Lanister" finds "Lannister".
2. No new dependency and no schema change.

### Negative and risks

1. Fuzzy matches may show a few unrelated names.
2. Phonetic translations ("Catelyn" / "Кейтилин") may still not match.
3. Recently viewed does not travel between devices.

### Neutral

1. Searching notes and tags is not done.
