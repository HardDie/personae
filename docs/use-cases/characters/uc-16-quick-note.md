# UC-16: Add a quick note while reading

**Module:** `src/ui/EntryCard.svelte`, `src/domain/notes.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A fact and its page are saved in a few seconds
**Preconditions:** The character card is open

## Main scenario (happy path)

1. The reader taps "Add note" at the bottom and types a fact.
2. The page/chapter field already holds the last value for this work.
3. The reader changes it if needed, e.g. "p. 212".
4. The reader taps "Save note".
5. The note appears on top of the list with its place.
6. The note box closes; the "Add note" button is back.

## Alternative scenarios and errors

* **2a. Nothing typed yet in this work:** The place field is empty.
* **2b. The card is from another series:** No place is remembered.
* **4a. Empty note:** "Save note" is disabled.
* **5a. Series with two or more works:** The place shows the work title too.
* **5b. Edit a note:** The reader changes its text; it saves on leaving the field.
* **5c. Text cleared:** The note is removed.
* **4b. Close (×):** The box closes; nothing is saved.

## Postconditions

* Notes are saved with the character, oldest first.
* The last place is device state per work; it is not in backups.
