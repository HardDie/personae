# UC-12: Manage editions

**Module:** `src/ui/WorkCard.svelte`, `src/domain/editions.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The work ticks its translations or dubs from the series; one is active
**Preconditions:** The work's card is open

## Main scenario (happy path)

1. The reader types an edition name, e.g. "Russian, transl. Soshkin".
2. The reader taps **Add**; the edition joins the series and is ticked.
   The first edition of the book becomes active.
3. The reader adds more editions.
4. The reader picks the active edition with its radio button.

## Alternative scenarios and errors

* **1a. Rename:** The reader edits the name; it saves on leaving the field.
  Every book of the series shows the new name.
* **4a. Untick the active edition:** The first remaining one becomes active.
* **1b. Empty name:** Nothing is added.
* **1c. The series has this name already:** That edition is ticked; no copy is made.
* **3a. Another book of the series:** Its card lists the series editions.
  The reader ticks the ones this book has.
* **4b. Untick an edition:** It leaves this book only.
  Used by no book: hidden in the series; its names are kept.
* **4c. Pick an unticked edition as active:** It is ticked too.

## Postconditions

* Character names of the active edition are shown first (UC-13).
* Editions are shared by the books of the series.
