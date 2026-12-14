# UC-52: Keep notes on the book

**Module:** `src/ui/Home.svelte`, `src/domain/homeTabs.ts`, `src/domain/notes.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A fact about the book, not one character, is saved in a few seconds
**Preconditions:** A book is being read

## Main scenario (happy path)

1. Home shows the tabs People · Notes.
2. The reader taps **Notes**.
3. The notes of the book read now show, newest first.
4. The bottom bar shows "Add note" instead of the find field.
5. The reader taps "Add note" and types a fact.
6. The page/chapter field already holds the last value for this book.
7. The reader taps "Save note".
8. The note appears on top of the list with its place.

## Alternative scenarios and errors

* **3a. No notes yet:** A short hint says what notes are for.
* **6a. A character note was made last:** Its place shows here too.
  * A place typed here shows on the next character note.
* **7a. Empty note:** "Save note" is disabled.
* **7b. Close (×):** The box closes; nothing is saved.
* **8a. Edit a note:** The reader changes its text; it saves on leaving the field.
* **8b. Text cleared:** The note is removed.
* **2a. Reading mode is on:** Only People and Notes show; Notes works the same.
* **3b. The reader switches books:** The Notes tab shows that book's notes.
* **2b. Places or other kinds exist:** Their tabs follow Notes.

## Postconditions

* Notes are saved with the book, oldest first, and go into backups.
* The tab is kept while the app runs; a relaunch opens People.
* The last place is device state per book; it is not in backups.
