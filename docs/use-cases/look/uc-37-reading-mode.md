# UC-37: Reading mode

**Module:** `src/ui/Home.svelte`, `src/storage/repo.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Home shows only what is needed while reading
**Preconditions:** A book is being read

## Main scenario (happy path)

1. The reader taps the book button on the "Reading now" row.
2. The button shows as pressed.
3. Home keeps the book title, the find field and Recent.
4. Tabs, sort, filter, "Add many" and the full list hide.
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

## Postconditions

* The choice is saved on this device only.
* Backups do not carry it.
