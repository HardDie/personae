# 9. Card fields per series

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. A new character card showed every field at once.
2. Many books need only a name, notes and relations.
3. No field is useless; each book needs a different set.
4. A character belongs to a series, not to one book.

## Considered options

1. **Field set per series, edited from any book's screen**
   1. Won. One series → one answer for every card.
   2. A one-book series looks like a per-book setting.
2. **Field set per work**
   1. Lost. A character in two books has no single answer.
3. **One global setting**
   1. Lost. A fantasy saga and a short novel need different fields.
4. **Collapsible "More" section on the card**
   1. Lost. Still one tap away from clutter on every card.

## Decision

Use option 1.

1. Always on the card: name, notes, quick notes, relations.
   1. Edition names and "Appears in" keep their own conditions.
2. Optional fields (`CardField`), in card order:
   1. `aliases`, `summary`: on by default.
   2. `status`, `gender`, `race`, `age`: off by default.
   3. `occupation`, `location`, `tags`: off by default.
   4. `firstSeen`, `appearance`: off by default.
3. `Universe.cardFields` lists the fields that are on.
   1. Logic lives in `src/domain/cardFields.ts`.
   2. A new series and the default library get the default set.
   3. A new book joins its series' set.
4. A hidden field is not displayed anywhere.
   1. Not on the card, even when it has a value.
   2. Its data is kept; turning it on shows it again.
   3. Hidden `status`: no † in the list.
   4. Hidden `summary`: no summary line in the list.
   5. Hidden `aliases`: aliases leave the list's "(…)" names.
5. Hidden fields leave filters and sort ([006](006-list-search-filter-sort.md)).
6. Data is still filled in the background.
   1. New characters get `firstSeen` even when it is hidden.
   2. Kinship words still follow a stored `gender`.
   3. Search still matches hidden aliases.
7. The card links to the settings: "More fields…".
   1. It opens the work being read, else the oldest work of the series.
8. Storage: Dexie v6; `upgradeUniverse` sets the default set.
   1. No data-based guess: the app has no users yet.
   2. `updatedAt` is not changed by the upgrade.
9. Backup `schemaVersion` 5.
   1. Older files get the default set on import.
   2. Merge: newest universe `updatedAt` wins, as for all records.

## Consequences

### Positive

1. A first card shows four inputs and two buttons.
2. Readers add fields when a book needs them.

### Negative and risks

1. A reader may not find a hidden field.
   1. "More fields…" on every card points to the setting.
2. Data typed before hiding is invisible until the field returns.
3. Series name and field set share a record; the newer edit wins on merge.

### Neutral

1. Other kinds drop character-only fields ([011](011-entry-kinds-and-links.md)).
   1. Own field sets per kind are deferred.
