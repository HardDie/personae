# UC-19: Filter and sort the list

**Module:** `src/ui/Home.svelte`, `src/domain/filter.ts`, `src/domain/sort.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader narrows and orders the character list
**Preconditions:** The series has at least one character

## Main scenario (happy path)

1. The reader picks a sort: name, recently added, recently viewed, first seen.
2. The list is reordered.
3. The reader taps "Filter".
4. The reader picks a tag, a work and a status.
5. The list shows characters that match all of them.
6. The button shows the count, e.g. "Filter · 2".

## Alternative scenarios and errors

* **1a. Search typed:** Results are ordered by match quality, not by the sort.
* **1b. First seen:** Work order in the series, then page numbers.
  * "S2E3" compares as season 2, episode 3.
  * Characters without the marker come last.
* **1c. Recently viewed:** Never-viewed characters come last, by name.
* **4a. One work only:** The work picker is hidden.
* **5a. Nobody matches:** "No characters match the filter."
* **6a. "Clear filter":** All parts are reset.
* **4b. Tags or Status turned off (UC-26):** That picker is hidden.
  * A tag or status already picked is dropped.
* **1d. First seen turned off (UC-26):** The option is hidden; the list sorts by name.

## Postconditions

* The sort is kept on this device across launches.
* The filter is kept while the app runs; a relaunch resets it.
