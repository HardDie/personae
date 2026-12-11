# UC-44: Series graph in full screen

**Module:** `src/ui/SeriesGraph.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** The whole phone screen for a busy graph
**Preconditions:** The series graph is open (UC-42)

## Main scenario (happy path)

1. The reader taps the full screen button at the canvas corner.
2. The graph covers the screen.
3. Header, title, switch and filter are gone.
4. **Fit** and **Exit full screen** stay at the corner.
5. The reader pinches, drags and taps names as before.
6. The reader taps **Exit full screen**; the screen comes back.

## Alternative scenarios and errors

* **6a. Browser Back or the Android back gesture:** Leaves full screen.
* **6b. Escape on a keyboard:** Leaves full screen.
* **6c. Lost in the drawing:** **Fit** shows all of it again.

## Postconditions

* The graph keeps its layout; nothing is saved.
