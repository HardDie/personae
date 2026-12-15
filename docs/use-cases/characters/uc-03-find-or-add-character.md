# UC-03: Find or add a character

**Module:** `src/ui/Home.svelte`, `src/domain/search.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Open a known character or create a new one in one step
**Preconditions:** The app is open on the home screen

## Main scenario (happy path)

1. The reader types a name into "Find or add a character…" at the bottom.
2. Matching characters appear; names and aliases are searched.
3. Better matches come first: exact, prefix, word prefix, substring.
   Typos and the other alphabet come last; see UC-22.
4. The reader taps a character; its card opens.

## Alternative scenarios and errors

* **2a. No exact match:** An **Add "Name"** button appears.
  * The reader taps it, or presses Enter.
  * A character is created and its card opens.
* **2b. Accents, case, ё:** They are ignored when matching.
* **1a. Empty list:** A hint asks for the first name met in the book.
* **2c. Several works in the series:** Search covers the whole series.
  * The new character is linked to the work being read now.
* **2d. Edition names:** The list shows the name of the active edition, other names in brackets.
* **1b. On-screen keyboard:** The bar with the field stays above it.
* **2e. Other kinds:** Search covers places, groups, items, terms; see UC-28.
* **1c. Typing a name:** The results scroll to the top of the screen.
  * The header, tabs and sort scroll out of view.
  * The best matches show above the keyboard.
  * Clearing the field returns to the earlier place in the list.
  * On iOS the bar with the field stays above the keyboard while typing.

## Postconditions

* The new character is saved on the device.
