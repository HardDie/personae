# UC-24: Edit or remove a relation

**Module:** `src/ui/RelationChips.svelte`, `src/domain/relation.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A relation says what the reader now knows
**Preconditions:** The card shows at least one relation chip

## Main scenario (happy path)

1. The reader taps ✎ on a chip.
2. An editor opens under the chips.
3. The reader changes the type, e.g. Enemy → Friend.
4. The reader types a note: "secretly", "former".
5. The reader taps **Done**; the chip shows the new word and the note.

## Alternative scenarios and errors

* **4a. Series with two or more works:** From and Until pick works.
  * The chip shows "Book 1 → Book 3", "from Book 2" or "until Book 1".
  * All relations always show; the scope is only a label.
* **5a. Remove relation:** The chip goes away.
  * A toast offers **Undo** for 6 seconds.
* **5b. The other character is deleted:** Its chips are hidden.
  * Undo of that delete brings them back.

## Postconditions

* Changes save as they are made; there is no Save button.
* Both cards show the edited relation.
