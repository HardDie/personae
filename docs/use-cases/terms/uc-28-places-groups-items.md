# UC-28: Track places, groups, items and terms

**Module:** `src/ui/Home.svelte`, `src/ui/EntryCard.svelte`, `src/domain/kinds.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Winterfell is kept as a place, not as a character
**Preconditions:** A book is being read

## Main scenario (happy path)

1. The reader adds "Winterfell" from the list; it is a character.
2. On the card, the reader taps the faded word "character" by the name.
3. A chooser shows: character, place, group, item, term.
4. The reader taps **place**; the card saves at once.
5. The card hides status, gender, race, age, occupation, location.
6. Back on the list, tabs appear: People · Places.
7. People stays open; Winterfell is under Places.

## Alternative scenarios and errors

* **1a. Places tab open:** The reader types "Castle Black".
  * The button reads **Add place "Castle Black"**.
  * The new entry is a place.
* **1b. Add many on a tab:** "Add many places" adds places.
* **4a. Back to character:** The hidden fields return with their data.
* **6a. Last place changed back:** The Places tab disappears.
* **7a. Search:** Typing on any tab finds every kind.
  * Other kinds show a faded word: "Winterfell place".
* **7b. Relaunch:** The list opens on People again.
* **5a. "Who is it" example:** The placeholder fits the kind.
  * Place: "the old mill by the river"; group: "a guild of thieves".
  * Item: "the hero's sword"; term: "a word for a travelling knight".

## Postconditions

* The entry has the chosen `kind`; nothing else changes.
