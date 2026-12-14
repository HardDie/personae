# 11. Entry kinds and links

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Readers track places, houses, items and made-up words too (ideas 20).
2. `Entry.kind` exists since v1; only `character` was ever written.
3. Places and groups need links: "member of", "lives in" (ideas 20.3).
4. Relations already live in one table ([008](008-relations.md)).
5. Card fields are set per series ([009](009-card-fields-per-series.md)).

## Considered options

1. **One `Entry` with a `kind`**
   1. Won. Names, notes, search, merge and backup work for every kind.
2. **A table per kind**
   1. Lost. Five copies of the same screens, merge and backup code.
3. **Kind picked in an always-visible select on the card**
   1. Lost. Clutters every character card for a rare change.
4. **Kind from the list tab; a quiet marker on the card changes it**
   1. Won. Character cards look as before; the marker is one tap away.
5. **Links as new built-in relation types**
   1. Won. No new table; merge and graphs need nothing new.

## Decision

Use options 1, 4 and 5.

1. Kinds: `character`, `place`, `group`, `item`, `term`.
   1. Logic lives in `src/domain/kinds.ts`.
   2. An unknown kind (newer app) reads as `term`.
   3. `normalizeKind` runs on import and on every repo read.
2. No Dexie version and no backup `schemaVersion` bump.
   1. The field existed; the shape of data does not change.
3. Home list tabs: People · Places · Groups · Items · Terms.
   1. People always; other tabs only when they have entries.
   2. A Notes tab follows People; the bar always shows, see [024](024-book-notes.md).
   3. The tab is kept in memory; People after a relaunch.
   4. A typed search covers every kind.
   5. Search results mark other kinds with a faded word: "place".
4. New entries take the kind of the open tab.
   1. "Add many" does the same.
   2. On the Notes tab and in reading mode, new entries are characters.
5. The card shows its kind as a faded word right of the name.
   1. Tapping it opens a chooser of all five kinds.
   2. The back link and the delete button name the kind.
6. Fields: the series' card fields minus character-only ones.
   1. Character-only: status, gender, race, age, occupation, location.
   2. Their data is kept when the kind changes.
   3. The status filter skips other kinds.
7. Links are a fifth relation group `link`, label "Links".
   1. `member-of` ↔ `has-member`.
   2. `lives-in` ↔ `home-of`.
   3. `owns` ↔ `owned-by`.
   4. `located-in` ↔ `contains`.
   5. Stored like any relation: "from is <type> of to".
8. Link words describe the card's own entry.
   1. Arya: "Member of · House Stark"; Stark: "Has member · Arya".
   2. Kinship words still describe the other entry.
   3. The picker stores the reverse role of the link button tapped.
9. Links never restrict kinds; any entry can link to any.
   1. Links come first in the picker on non-character cards.
   2. A new entry from the picker gets a kind from the role.
   3. "Member of" makes a group; "Lives in", "Located in" make places.
   4. "Owns" makes an item; everything else makes a character.
10. A group card lists its members apart from other relations.
    1. Section "Members (N)" with an "Add member" link.
    2. "Add member" opens the picker with the role set.
    3. Route: `#/entry/<id>/relate/member-of`.

## Consequences

### Positive

1. One card, one search and one backup for every kind.
2. Books with only characters look exactly as before.
3. Graphs can colour links apart from family and friends.

### Negative and risks

1. Nothing stops odd links, e.g. a sword that is someone's mother.
2. A newer app's unknown kind is saved back as `term` on edit.
3. Readers find tabs only after the first non-character entry.

### Neutral

1. Own card-field sets per kind are deferred.
