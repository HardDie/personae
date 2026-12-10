# UC-13: Name a character per edition

**Module:** `src/ui/EntryCard.svelte`, `src/domain/names.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Each translation shows the name the reader sees in the book
**Preconditions:** The character appears in a work that has editions

## Main scenario (happy path)

1. The card shows "Name in <work> · <edition>" for each edition.
2. The reader types "Эддард Старк" for the Russian edition.
3. The reader goes home while reading that work with that edition active.
4. The list shows "Эддард Старк (Eddard Stark)".

## Alternative scenarios and errors

* **2a. Field left empty:** The global name is used.
* **4a. Another edition is active:** Its name, or the global name, is shown.
* **1a. Search:** Typing any edition name finds the character.

## Postconditions

* Edition names are saved with the character.
