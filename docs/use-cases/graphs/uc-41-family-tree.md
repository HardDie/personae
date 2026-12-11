# UC-41: See a character's family tree

**Module:** `src/ui/GraphScreen.svelte`, `src/domain/familyTree.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Robb's parents, grandparents, siblings and children in rows
**Preconditions:** A character with a family relation to another character

## Main scenario (happy path)

1. Robb's card shows **Family tree** next to **Graph**.
2. The reader taps it.
3. "Family tree · Robb" opens; one row per generation.
4. Grandparents on top, then parents, then Robb's row.
5. Robb's siblings share his row; his wife Talisa sits next to him.
6. Children and grandchildren go below, under their parents.
7. A legend names the lines: parent and child, spouses, siblings.
8. The reader taps Ned; Ned's card opens.

## Alternative scenarios and errors

* **1a. Only friends, foes or links:** No **Family tree** link.
* **1b. A place, group, item or term:** Never a **Family tree** link.
* **3a. Places and other kinds:** Left out of the tree.
* **4a. Great-grandparents:** Left out; two generations each way.
* **5a. Siblings not linked:** Children of Robb's parents still join.
* **6a. Wide family:** The tree starts around Robb; the reader drags to see more.

## Postconditions

* Nothing is saved; the tree is drawn from the data each time.
