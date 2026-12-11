# UC-05: Delete a character with undo

**Module:** `src/ui/EntryCard.svelte`, `src/storage/repo.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Remove a character without fear of mistakes
**Preconditions:** The character card is open

## Main scenario (happy path)

1. The reader taps **Delete character** (or **Delete place**, and so on).
2. The character is soft-deleted; the list opens.
3. A toast shows "deleted" with **Undo** for 6 seconds.

## Alternative scenarios and errors

* **3a. Reader taps Undo:** The character is restored and its card opens.
* **3b. Toast is gone:** The character can be restored from Trash (UC-32).

## Postconditions

* The character is hidden from list and search.
* The record stays in the database with `deletedAt`.
