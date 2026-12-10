# UC-03: Find or add a character

**Module:** `src/ui/Home.svelte`, `src/domain/search.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Open a known character or create a new one in one step
**Preconditions:** The app is open on the home screen

## Main scenario (happy path)

1. The reader types a name into "Find or add a character…".
2. Matching characters appear; names and aliases are searched.
3. Better matches come first: exact, prefix, word prefix, substring.
4. The reader taps a character; its card opens.

## Alternative scenarios and errors

* **2a. No exact match:** An **Add "Name"** button appears.
  * The reader taps it, or presses Enter.
  * A character is created and its card opens.
* **2b. Accents, case, ё:** They are ignored when matching.
* **1a. Empty list:** A hint asks for the first name met in the book.

## Postconditions

* The new character is saved on the device.
