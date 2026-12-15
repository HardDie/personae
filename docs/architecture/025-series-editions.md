# 25. Editions belong to the series

* **Status:** Accepted; card name editing amended by [026](026-name-follows-active-edition.md)
* **Date:** 2026-12-14
* **Authors:** @HardDie

---

## Context

1. [004](004-series-works-editions.md) embedded editions in a work.
   1. Edition names carried `workId` + `editionId`.
2. A series is often read in one translation.
   1. The reader had to add it to every book again.
   2. Each name had to be typed once per book.
3. The author's two cases:
   1. One book read twice, in two editions.
   2. Book 1 in translation A, book 2 in translation B.
4. The active edition stays a per-book choice.

## Considered options

1. **Editions on the universe; books pick ids**
   1. Won. One list per series; names typed once per edition.
   2. Universe and work records already exist; no new table.
2. **An editions table**
   1. Lost. One more table to back up, merge and soft-delete.
3. **Keep per-work editions, copy names between same labels**
   1. Lost. Two copies of one name drift apart.
4. **Names per book + edition, as before**
   1. Lost. The author wants a name typed once per edition.

## Decision

Use option 1.

1. `Universe.editions: Edition[]`: the series editions.
2. `Work.editionIds`: the editions this book has.
   1. `Work.activeEditionId` stays; one of `editionIds`.
   2. The first edition ticked becomes active.
   3. Unticking the active one activates the first remaining.
3. Edition names: `main` names with `editionId` only.
   1. One name per edition, shared by every book with it.
   2. Display: active edition's name, else the global main name.
   3. Search matches every name.
   4. Which name the card edits: see [026](026-name-follows-active-edition.md).
4. Book card (`WorkCard.svelte`) manages editions.
   1. A row per series edition: checkbox, label, radio.
   2. The checkbox says whether this book has the edition.
   3. The radio picks the active one; it ticks the edition too.
   4. Renaming a label renames it for the whole series.
   5. "Add" reuses an edition with the same label, else adds one.
   6. A row unticked stays listed until the card is left.
5. An edition no live book uses is hidden, not deleted.
   1. Its names stay in data and backups.
   2. Typing its label again brings it and its names back.
   3. Restoring a book from Trash brings its editions back.
6. A new book in a series starts with an edition.
   1. The active one of the most recently added live book.
   2. "Most recent" is by `createdAt`.
7. The character card shows one name field per visible series edition.
   1. Not only editions of books the entry appears in: simpler.
   2. Amended by [026](026-name-follows-active-edition.md): the active one is the top field.
8. Merge of duplicates copies an edition name the survivor lacks.
9. Merge import joins universe edition lists by id.
   1. The winning record's labels win.
   2. A local series that only gains editions keeps `updatedAt`.
10. Upgrade: Dexie v11, backup `schemaVersion` 10.
    1. Logic: `moveEditionsToSeries` in `src/domain/migrate.ts`.
    2. Same labels in a series merge: trimmed, any case.
    3. The merged edition keeps the oldest book's id and label.
    4. Conflicting names: the newest book (`createdAt`) wins.
    5. The other names become global aliases.
    6. Names equal to one kept, ignoring case, are dropped.
    7. `updatedAt` is not changed.
    8. Older backups are upgraded the same way on import.

## Consequences

### Positive

1. A name is typed once per translation for the whole series.
2. A new book needs no edition setup.
3. Both author cases work with the same model.

### Negative and risks

1. Two devices editing one series' editions: universe records still race.
   1. Merge import joins the lists, so no edition is lost.
   2. A rename on one device may lose to the other.
2. Hidden editions stay in the universe record forever.
3. Two editions renamed to one label stay two editions.

### Neutral

1. Domain logic: `src/domain/editions.ts`.
2. Supersedes the editions part of [004](004-series-works-editions.md).
3. Card name editing amended by [026](026-name-follows-active-edition.md).
