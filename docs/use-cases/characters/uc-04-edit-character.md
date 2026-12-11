# UC-04: Edit a character

**Module:** `src/ui/EntryCard.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** Record what the reader learned about a character
**Preconditions:** The character card is open

## Main scenario (happy path)

1. The reader edits the name, aliases, summary, appearance or notes.
2. The app saves 0.4 s after the last keystroke.
3. The reader goes back to the list.

## Alternative scenarios and errors

* **1a. Name cleared:** The previous name is kept.
* **1b. Aliases:** Comma separated; empty and duplicate items are dropped.
* **3a. Leaves before autosave fires:** The pending change is saved on leave.
* **1c. Unknown or deleted id in the URL:** The card says it does not exist.
* **1d. Field turned off for the series:** It is not on the card (UC-26).

## Postconditions

* Changes survive app restart.
* `updatedAt` is set to the save time.
