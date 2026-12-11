# UC-40: See an entry's relations as a graph

**Module:** `src/ui/GraphScreen.svelte`, `src/domain/graph.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Arya and everyone tied to her, drawn as a picture
**Preconditions:** The entry has at least one relation

## Main scenario (happy path)

1. Arya's card shows **Graph** right of the "Relations" heading.
2. The reader taps it.
3. "Graph · Arya" opens; Arya sits in the middle.
4. Her neighbours sit round her: family, friends, foes, other, links.
5. Each line carries a word about the far end: "mother", "lives in".
6. Lines among neighbours show too, faint and without a word: Catelyn and Ned.
7. A legend names the line colours drawn.
8. The reader taps Catelyn; Catelyn's card opens.

## Alternative scenarios and errors

* **1a. No relations:** The card shows no **Graph** link.
* **3a. Place, group, item or term:** It is a square with its kind word.
* **3b. Deep link to an entry without relations:** "No relations yet."
* **5a. Gender unknown:** The neutral word: "parent".
* **8a. Back:** **‹ Arya** or the browser's Back returns to the card.
* **8b. Busy graph:** The reader pinches or drags to look around.

## Postconditions

* Nothing is saved; the graph is drawn from the data each time.
