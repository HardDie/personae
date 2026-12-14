# 8. Relations

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. Readers need "who is whose mother, friend, enemy" (ideas 6).
2. Backups merge per record; the newer `updatedAt` wins ([003](003-backup-file-and-merge.md)).
3. Phase 5 links entries of other kinds: "member of", "lives in".
4. Phase 6 merges duplicates; Phase 9 draws graphs.
5. Kinship words depend on gender: mother, father, parent.

## Considered options

1. **Own table `relations`, one record per link**
   1. Won. Links added on two phones both survive a merge.
   2. One record shows on both cards; they never disagree.
   3. Graphs read one universe with one query.
2. **A list of relations on each entry**
   1. Lost. Last write wins per entry drops links made on another phone.
   2. Two copies per link can drift apart.
3. **Custom types in a `relationTypes` table**
   1. Lost. Another table, screen and merge case; renames are rare.

## Decision

Use option 1; custom words live on the relation.

1. Record: `universeId`, `fromId`, `toId`, `type`, `note`.
   1. Optional `fromWorkId`, `untilWorkId`: a work-level time scope.
   2. Reads "from is <type> of to": parent from Catelyn to Arya.
   3. Symmetric types are stored once; direction does not matter.
2. Built-in types are code, not data: `src/domain/relationTypes.ts`.
   1. Each has an inverse; symmetric types are their own inverse.
   2. Groups: family, friendly, hostile, other, link; graphs colour by them.
   3. Kinship is neutral in data; the word follows the gender.
   4. The words live in the UI dictionaries, `src/i18n/`; see [016](016-ui-language-i18n.md).
3. The word on a chip describes the other entry.
   1. It is gendered by that entry's `gender`; unknown gives the neutral word.
   2. Arya's card: "Mother · Catelyn"; Catelyn's card: "Daughter · Arya".
   3. Links describe the card's own entry; see [011](011-entry-kinds-and-links.md).
4. Custom types: `type: 'custom'`, `label`, optional `inverseLabel`.
   1. `label` is what `from` is to `to`; empty inverse means the same word.
   2. Words used in the series are suggested.
   3. Custom words are not gendered.
   4. Custom types used in the series are chips under "Your own".
      1. Each pair shows both ways; newest first.
      2. One tap picks both words; `customRoleSuggestions()`.
5. Unknown type ids (newer app) show as "related"; nothing breaks.
6. Relations never cross a universe; the picker searches one series.
7. Delete is soft and does not cascade.
   1. Deleting a character keeps its relations; readers skip dead ends.
   2. Undo and the future trash bring them back.
8. A second identical link is not saved; a toast says so.
9. Storage: Dexie v5 adds `relations`.
   1. Indexes: `universeId`, `fromId`, `toId`, `updatedAt`.
   2. No data upgrade; the table starts empty.
10. Backup `schemaVersion` 4 adds `relations`.
    1. Files v1–v3 import with no relations.
11. Card UI: `RelationChips.svelte`; picker: `RelationPicker.svelte`.
    1. The picker is the route `#/entry/<id>/relate`; Back returns to the card.
    2. The scope is only a label; all relations always show.

## Consequences

### Positive

1. Merge, backup and graphs need no special cases.
2. Phase 5 links are new built-in types in the same table.
3. Phase 6 merge re-points `fromId`/`toId`.

### Negative and risks

1. Renaming a custom word means editing each relation.
2. Last write wins per relation: two edits of one link keep the newer.
3. Relations to deleted entries stay until a trash cleanup exists.

### Neutral

1. The built-in catalog changes only with an app release.
