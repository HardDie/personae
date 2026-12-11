# UC-21: Add many characters at once

**Module:** `src/ui/BulkAdd.svelte`, `src/domain/bulk.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A cast list becomes characters in one step
**Preconditions:** A work is being read

## Main scenario (happy path)

1. The reader taps "Add many" on the home screen.
2. The reader pastes names, one per line.
3. The preview lists new names and names already there.
4. The reader taps "Add N characters".
5. The app adds them and shows "Added N characters".

## Alternative scenarios and errors

* **1a. Empty list:** The hint links to "paste a list of names".
* **2a. Blank lines, list markers, repeats:** Dropped.
  * Markers: "- ", "* ", "• ", "1. ", "2) ".
* **3a. Name exists (name or alias, any case):** Skipped.
* **4a. Nothing new:** The button is disabled.
* **1b. Another tab open:** The screen adds places, groups and so on; see UC-28.

## Postconditions

* New characters belong to the series being read.
* They are linked to the work being read.
* First seen is set like a single add (UC-18).
