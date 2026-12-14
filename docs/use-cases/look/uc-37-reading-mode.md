# UC-37: Reading mode

**Module:** `src/ui/Home.svelte`, `src/storage/repo.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Home shows only what is needed while reading
**Preconditions:** A book is being read

## Main scenario (happy path)

1. The reader taps the book button on the "Reading now" row.
2. The button shows as pressed.
3. Home keeps the book title, Recent, the find field and the character list.
4. Tabs, sort, filter and "Add many" hide.
5. The reader types a name; matches show below.
6. The reader taps one; its card opens.
7. The reader closes and opens the app.
8. Home opens in reading mode again.

## Alternative scenarios and errors

* **1a. Tap again:** The full Home comes back.
* **5a. No match:** "Add" makes a new character.
  * A place or other kind tab chosen before does not apply.
* **5b. A filter was set:** It does not hide matches here.
* **8a. Another device:** Each device keeps its own choice.
* **3a. The reader wants another book:**
  * The title is plain text; it does not open the Library.
  * The reader turns reading mode off first.
* **3b. The reader looks for Settings:**
  * The header hides the Settings button while reading.
  * It comes back when reading mode is off.
* **8b. Two or more books are Reading:** The launch picker does not ask (UC-35).

## Postconditions

* The choice is saved on this device only.
* Backups do not carry it.
