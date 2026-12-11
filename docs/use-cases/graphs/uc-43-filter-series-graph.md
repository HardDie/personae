# UC-43: Filter the series graph

**Module:** `src/ui/SeriesGraph.svelte`, `src/domain/universeGraph.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Only friends and foes, or only people, on the graph
**Preconditions:** The series graph is open (UC-42)

## Main scenario (happy path)

1. The reader taps **Filter**.
2. Chips show the line groups: Family, Friends, Foes, Other, Links.
3. Below, chips show the kinds: People, Places, Groups, Items, Terms.
4. The reader taps **Family**; the chip is struck through.
5. Family lines go; the people stay.
6. The reader taps **Places**; places and their lines go.
7. The button reads **Filter · 2**.
8. **Clear filter** shows everything again.

## Alternative scenarios and errors

* **2a. A group with no lines here:** No chip for it.
* **3a. Only one kind present:** No kind chips.
* **6a. Every kind hidden:** "Nothing matches the filter."
* **8a. The reader leaves and comes back:** The filter is kept.
* **8b. The app is closed:** The filter resets.

## Postconditions

* Nothing is saved to the data.
