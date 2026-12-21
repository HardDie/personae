# UC-23: Relate two characters

**Module:** `src/ui/RelationPicker.svelte`, `src/domain/relation.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** "Catelyn is Arya's mother" is saved in a few taps
**Preconditions:** A character card is open

## Main scenario (happy path)

1. The reader taps **Relate** in the card's bottom bar.
2. The picker asks "Who is this to Arya?".
3. The reader taps a type, e.g. "Parent (mother / father)".
4. A search field opens at the bottom with the keyboard.
5. The reader types part of a name and taps the character.
6. The card opens again with a chip "Mother · Catelyn".
7. Catelyn's card shows "Child · Arya", or "Daughter" when Arya is female.

## Alternative scenarios and errors

* **3a. Change:** The reader taps **Change** and picks another type.
* **3b. Own type:** See [UC-25](uc-25-custom-relation-type.md).
* **5a. Name not found:** The reader taps **Add "Name"**.
  * A new character is made like on Home, with first seen.
  * The relation links to it.
* **5b. Same relation exists:** Nothing is saved; a toast says "Already linked".
* **6a. Gender unknown:** The chip uses the neutral word: "Parent".
* **6b. The reader taps a chip:** The other character's card opens.
* **5c. Typing a name:** The results scroll to the top, like on Home.
  * The back link and the chosen type scroll out of view.
  * Clearing the field brings them back.

## Postconditions

* One relation record links both characters.
* Both cards show it, each with its own word.
