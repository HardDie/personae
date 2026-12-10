# UC-12: Manage editions

**Module:** `src/ui/WorkCard.svelte`, `src/domain/work.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The work lists its translations or dubs; one is active
**Preconditions:** The work's card is open

## Main scenario (happy path)

1. The reader types an edition name, e.g. "Russian, transl. Soshkin".
2. The reader taps **Add**; the first edition becomes active.
3. The reader adds more editions.
4. The reader picks the active edition with its radio button.

## Alternative scenarios and errors

* **1a. Rename:** The reader edits the name; it saves on leaving the field.
* **4a. Remove the active edition:** The first remaining one becomes active.
* **1b. Empty name:** Nothing is added.

## Postconditions

* Character names of the active edition are shown first (UC-13).
