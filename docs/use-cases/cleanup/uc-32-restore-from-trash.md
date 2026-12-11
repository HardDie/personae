# UC-32: Restore from Trash

**Module:** `src/ui/Trash.svelte`, `src/domain/trash.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Something deleted days ago is back
**Preconditions:** A book or entry was deleted less than 30 days ago

## Main scenario (happy path)

1. The reader opens Settings.
2. The Trash section shows **Open Trash (N)**.
3. The reader taps it; Trash lists deleted books and entries.
4. Each row shows the name, "N days left" and **Restore**.
5. The reader taps **Restore** on "Ghost".
6. A toast says "“Ghost” restored"; the row goes away.
7. Ghost is back in the list.

## Alternative scenarios and errors

* **3a. Nothing deleted:** Trash says "Trash is empty."
* **3b. Several series:** Rows also name their series.
  * A book row skips the name when it equals the book title.
* **4a. A book row:** It reads "Book · with 3 entries".
  * The entries deleted with the book are not rows of their own.
* **5a. Restore a book:** The book comes back.
  * If it was the last book, its series comes back too.
  * Only entries deleted with it come back.
  * Entries deleted earlier now show as rows of their own.
* **5b. Older than 30 days:** The row is gone from Trash.
  * The record stays in the database and in backups.

## Postconditions

* The record has no `deletedAt` and a new `updatedAt`.
* A backup merge carries the restore to other devices.
