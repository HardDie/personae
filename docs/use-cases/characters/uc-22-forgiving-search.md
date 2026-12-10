# UC-22: Find a name with typos or in another alphabet

**Module:** `src/domain/search.ts`, `src/domain/translit.ts`, `src/domain/fuzzy.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A character is found even when spelled differently
**Preconditions:** The series has characters

## Main scenario (happy path)

1. The reader types "Тирион" in the find field.
2. "Tyrion Lannister" is listed.
3. The reader types "Lanister".
4. "Tyrion Lannister" is listed.

## Alternative scenarios and errors

* **1a. Latin for a Cyrillic name:** "jon" finds "Джон Сноу".
* **3a. Typos allowed:** 1 from 4 letters, 2 from 8 letters.
* **3b. Shorter queries:** No typo is allowed.
* **2a. Ranking:** These matches come after plain matches.
* **2b. Not exact:** "Add" is still offered.

## Postconditions

* Only names are searched; notes and tags are not.
