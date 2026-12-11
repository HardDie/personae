# UC-42: See the whole series as a graph

**Module:** `src/ui/SeriesGraph.svelte`, `src/domain/universeGraph.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Everyone in the book or series and how they are tied, in one picture
**Preconditions:** Two entries of the series are related

## Main scenario (happy path)

1. Home shows **Graph** next to **Add many**.
2. The reader taps it.
3. "Graph · A Song of Ice and Fire" opens.
4. **This book** is on: entries that appear in the book read now.
5. Lines are coloured by group; a legend names them.
6. People with more ties are larger and keep their names longer.
7. The reader taps **Whole series**; every book's entries show.
8. The reader taps Catelyn.
9. Catelyn and her neighbours stay bright; the rest fades.
10. Her lines get words: "husband", "son", "father".
11. A bar shows "Catelyn", **Open card ›** and **Graph ›**.
12. **Open card ›** opens her card; Back returns to the graph.

## Alternative scenarios and errors

* **1a. No relations in the series:** No **Graph** link.
* **1b. Reading mode:** No **Graph** link.
* **4a. One book in the series:** No switch; all entries show.
* **4b. The book has no entries yet:** "No entries yet."
* **6a. Zoomed out:** Small names hide; pinch to read them.
* **6b. An entry without relations:** A small dot on its own.
* **6c. Dead character, status field on:** "Ned †".
* **9a. Tap on empty paper:** The pick clears.
* **11a. Entry without relations:** No **Graph ›** link.
* **11b. Graph ›:** Opens its local graph (UC-40).

## Postconditions

* Nothing is saved; the graph is drawn from the data each time.
* The switch stays until the app is closed.
