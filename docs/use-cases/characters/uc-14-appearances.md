# UC-14: Mark where a character appears

**Module:** `src/ui/EntryCard.svelte`, `src/ui/Home.svelte`, `src/domain/filter.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader sees who appears in the current book
**Preconditions:** The series has two or more works

## Main scenario (happy path)

1. The card shows "Appears in" with a checkbox per work of the series.
2. The reader checks the works the character appears in.
3. On the home screen the reader opens Filter and picks the work.
4. The list shows only characters of that work.

## Alternative scenarios and errors

* **2a. Character added while reading a work:** That work is already checked.
* **3a. "Any work":** All characters of the series are listed.
* **2b. A note per checked book:** See UC-48.
* **1a. Order of the books:** By year or in story order, as the series chose (UC-50).

## Postconditions

* Appearances are saved with the character.
