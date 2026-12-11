# UC-48: Note what a character is in each book

**Module:** `src/ui/EntryCard.svelte`, `src/domain/workNotes.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The card tells what the character is in each book of the series
**Preconditions:** The series has two or more books

## Main scenario (happy path)

1. The reader opens a character's card.
2. "Appears in" lists the books of the series; the book read now is marked.
3. Each checked book has a note field under it.
4. The reader types "scared girl" under Book 1.
5. The reader checks Book 4 and types "trained assassin" under it.
6. The notes save on their own.

## Alternative scenarios and errors

* **2a. One-book series:** No "Appears in" and no note fields.
* **3a. Book not checked:** No note field for it.
* **5a. Reader unchecks a book with a note:** The field hides; the note is kept.
  * Checking the book again shows the note.
* **5b. The series drops back to one book:** The notes hide and are kept.
  * Restoring the book from Trash shows them again.
* **6a. Two duplicates merge:** Two different notes of one book are joined (UC-33).

## Postconditions

* Notes per book are saved with the character and travel in backups.
