# UC-13: Name a character per edition

**Module:** `src/ui/EntryCard.svelte`, `src/domain/names.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Each translation shows the name the reader sees in its books
**Preconditions:** A book of the character's series has editions

## Main scenario (happy path)

1. The reader opens "Other editions" under the name; a field per edition.
2. The reader types "Эддард Старк" for the Russian edition.
3. The reader goes home while reading a book with that edition active.
4. The list shows "Эддард Старк (Eddard Stark)".

## Alternative scenarios and errors

* **2a. Field left empty:** The global name is used.
* **4a. Another edition is active:** Its name, or the global name, is shown.
* **1a. Search:** Typing any edition name finds the character.
* **4b. Another book with the same edition:** It shows the same name.
* **1b. Edition used by no book:** No field; the name is kept.
* **1c. The edition is active in the book read:** The top field edits it (UC-54).

## Postconditions

* Edition names are saved with the character, one per series edition.
