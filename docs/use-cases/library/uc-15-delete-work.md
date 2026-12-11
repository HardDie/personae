# UC-15: Delete a book or TV show

**Module:** `src/ui/WorkCard.svelte`, `src/storage/repo.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A work the reader no longer needs is gone
**Preconditions:** The work's card is open

## Main scenario (happy path)

1. The reader taps **Delete book** (or **Delete TV show**).
2. The app asks to confirm; characters stay in the series.
3. The work is removed; the library opens.

## Alternative scenarios and errors

* **2a. Last work of its series:** The warning says ALL its characters go too.
  * After confirm, the series and its characters are deleted.
* **3a. No work left at all:** The library is empty; the add form opens (UC-27).
* **2b. Reader cancels:** Nothing changes.
* **3b. Reader taps Undo in the toast:** The work comes back; its card opens.
  * Its series and characters come back too (UC-32).
* **3c. Toast is gone:** The work can be restored from Trash (UC-32).

## Postconditions

* Records are soft-deleted, so the delete reaches other devices via backup merge.
