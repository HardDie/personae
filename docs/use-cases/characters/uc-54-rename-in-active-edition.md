# UC-54: Rename a character in the edition being read

**Module:** `src/ui/EntryCard.svelte`, `src/domain/names.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A rename changes the name only in the edition being read
**Preconditions:** The book read has an active edition

## Main scenario (happy path)

1. Book 1 has edition First; the reader adds "Eddard Stark" there.
2. The name is saved as the global name and as First's name.
3. Book 2 joins the series with edition Second; the reader reads it.
4. The card's top field reads "Name · Second".
5. The reader types "Ned Stark"; it becomes Second's name.
6. Book 1 still shows "Eddard Stark".

## Alternative scenarios and errors

* **5a. Typo fixed in book 1:** First's name and the global name change.
  * The global name equaled First's old name, so it follows.
  * Book 2 has no own name yet; it shows the fix.
* **5b. Global name differs from the old edition name:** It stays.
* **5c. Field cleared or unchanged:** Nothing changes.
* **4a. Book without an edition, or no book read:** "Name" edits the global name.
* **3a. Character added before this phase:** No edition names; no backfill.
  * The first rename in an edition stays in that edition.
* **1a. Bulk add or "add and relate":** The edition name is saved too.

## Postconditions

* Only the active edition's name and, per 5a, the global name change.
* Other editions' names are untouched.
