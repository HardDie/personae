# UC-18: First seen marker

**Module:** `src/ui/Home.svelte`, `src/ui/EntryCard.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader knows where a character was met first
**Preconditions:** A work is being read

## Main scenario (happy path)

1. The reader adds a character from the home screen.
2. "First seen" is set to the work being read.
3. Its place is the last page/chapter typed in that work.
4. The card shows it; the reader may change the place.

## Alternative scenarios and errors

* **3a. No place typed yet in this work:** Only the work is stored.
* **4a. Series with two or more works:** The card also shows a work picker.
* **4b. Picker set to "—":** The marker is cleared.
* **4c. Place typed with no work picked:** The work being read is picked.
* **4d. First seen turned off (default):** The card hides it (UC-26).
  * New characters still get the marker; it shows once turned on.

## Postconditions

* The marker is saved with the character.
