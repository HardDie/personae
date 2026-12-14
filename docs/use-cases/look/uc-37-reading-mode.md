# UC-37: Reading mode

**Module:** `src/ui/Home.svelte`, `src/ui/readingMode.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Home shows only what is needed while reading
**Preconditions:** A book is being read

## Main scenario (happy path)

1. The reader taps the book button on the "Reading now" row.
2. The button shows as pressed.
3. Home keeps the book title, Recent, the find field and the character list.
4. Sort, filter, "Add many" and kind tabs hide; People and Notes stay.
5. The reader types a name; matches show below.
6. The reader taps one; its card opens.
7. The reader closes and opens the app.
8. Home opens with reading mode off.

## Alternative scenarios and errors

* **1a. Tap again:** The full Home comes back.
* **5a. No match:** "Add" makes a new character.
  * A place or other kind tab chosen before does not apply.
* **5b. A filter was set:** It does not hide matches here.
* **6a. The reader moves between screens:** Reading mode stays on until the app closes.
* **3a. The reader wants another book:**
  * The title is plain text; it does not open the Library.
  * The reader turns reading mode off first.
* **3b. The reader looks for Settings:**
  * The header hides the Settings button while reading.
  * It comes back when reading mode is off.
* **8a. Two or more books are Reading:** The launch picker asks as usual (UC-35).
* **4a. The reader taps Notes:** The book's notes show; see UC-52.

## Postconditions

* Reading mode lasts while the app runs; it is never saved.
* Backups do not carry it.
