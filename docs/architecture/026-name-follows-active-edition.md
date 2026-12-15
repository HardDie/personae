# 26. The card name edits the active edition

* **Status:** Accepted
* **Date:** 2026-12-15
* **Authors:** @HardDie

---

## Context

1. [025](025-series-editions.md) keeps one name per series edition.
2. The card's top field still edited the global name.
   1. "Name in <edition>" fields sat below it.
3. A new character got only a global name.
   1. Books without an own edition name fall back to it.
4. The author's report:
   1. Book 1 has edition First; characters are added there.
   2. Book 2 joins the series with edition Second.
   3. A rename in book 2 changed the name in book 1 too.

## Considered options

1. **Top field edits the active edition; global is a hidden fallback**
   1. Won. The reader edits the name they see in this book.
2. **Keep the global field; warn when other books share it**
   1. Lost. The reader still has to know which field to use.
3. **Backfill edition names for existing data**
   1. Lost. The author chose no backfill.
   2. Guessing which book a name came from is unreliable.

## Decision

Use option 1.

1. The top name field edits the active edition's name.
   1. Active edition: of the book read, if it is in the series.
   2. Label: "Name · <edition>".
   3. No active edition: it edits the global name, as before.
   4. Shows the edition name, else the global name.
2. The global name follows the edit in one case.
   1. When it equals the edition's old name.
   2. Compared trimmed, ignoring case.
   3. An edition with no own name never moves the global name.
3. A blank or unchanged value changes nothing.
   1. Opening a card never pins a fallback as an edition name.
4. The global name has no field of its own.
   1. Used by books without an edition and as placeholder.
5. Other visible editions fold under "Other editions".
   1. A `<details>` block, closed by default.
   2. One "Name in <edition>" field each.
   3. With no active edition it reads "Names in editions".
6. A new entry made while an edition is active gets two names.
   1. The global main name and the same value for that edition.
   2. Every path: quick add, bulk add, relation picker.
7. No backfill; no Dexie or backup `schemaVersion` change.
   1. Edition names already carry `editionId`.
8. Logic: `renameShown` in `src/domain/names.ts`.
   1. Creation: `editionId` argument of `createEntry`.

## Consequences

### Positive

1. A rename in one translation leaves the others alone.
2. A typo fix in the first book reaches books with no own name.
3. The card shows one name field instead of a list.

### Negative and risks

1. Old characters have no edition names.
   1. Their first rename in a book with an edition stays there.
   2. The global name then no longer follows from that book.
2. The global name cannot be edited while an edition is active.
   1. Read a book without an edition to change it.

### Neutral

1. Amends §3 and §7 of [025](025-series-editions.md) for the card.
2. Display and search rules of 025 are unchanged.
