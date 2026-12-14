# UC-53: Read the next book in the same translation

**Module:** `src/ui/Library.svelte`, `src/domain/editions.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A new book of a series shows the names of the translation already in use
**Preconditions:** A book of the series has an active edition

## Main scenario (happy path)

1. The reader adds a book to the series in the Library.
2. The new book gets the edition active in the most recently added book.
3. The Library line shows that edition.
4. Home lists the characters with their names in that edition.

## Alternative scenarios and errors

* **2a. No book of the series has an edition:** The new book has none.
* **2b. The new book is in another translation:** The reader adds it in the book card (UC-12).
  Its names are typed once for that edition (UC-13).
* **1a. A new series:** The book starts with no edition.

## Postconditions

* The new book has the inherited edition ticked and active.
