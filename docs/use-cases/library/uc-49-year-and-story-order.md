# UC-49: Set a book's release year and story order

**Module:** `src/ui/WorkCard.svelte`, `src/domain/work.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A book or TV show knows when it came out and where it sits in the story
**Preconditions:** The book or show is in the Library

## Main scenario (happy path)

1. In the Library the reader taps ✎ next to a book.
2. The book's screen shows "Release year" and "Story order".
3. The reader types 1996 as the year.
4. The reader types 2 as the story order.
5. Both save on their own.
6. The Library row now reads "Book · 1996 · Reading".

## Alternative scenarios and errors

* **2a. One-book series:** Only "Release year" shows.
* **3a. Text that is not a year (e.g. "19x" or 3000):** An error shows when the field is left.
  * The text is not saved; the old year stays.
* **3b. The reader clears the year:** The book has no year; the row drops it.
* **4a. A prequel:** The reader types 0 or a negative number.
* **4b. A story between two books:** The reader types 1.5 or "1,5".
* **4c. Text that is not a number:** An error shows when the field is left; nothing is saved.

## Postconditions

* Year and story number are saved with the book and travel in backups.
