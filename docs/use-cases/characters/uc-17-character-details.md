# UC-17: Fill in character details and tags

**Module:** `src/ui/EntryCard.svelte`, `src/domain/tags.ts`, `src/domain/suggest.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Key facts about a character are in fixed fields
**Preconditions:** The card of a character is open

## Main scenario (happy path)

1. The reader picks status: unknown, alive or dead.
2. The reader picks gender: unknown, female or male.
3. The reader types race / species, age, occupation and location.
4. Race / species suggests values used in the series.
5. The reader types a tag and presses Enter.
6. The tag appears as a chip.
7. The app autosaves like other fields.

## Alternative scenarios and errors

* **4a. Tags:** Suggestions come from tags used in the series.
* **5a. Comma:** A comma also adds the tag.
* **5b. Duplicate tag:** Ignored, case-insensitive.
* **5c. Leaving the tag field:** Typed text is added as a tag.
* **6a. Remove:** Tapping × on a chip removes the tag.
* **1a. Dead:** The list shows † after the name.
* **1b. Fields off by default:** The reader turns them on first (UC-26).
* **1c. Status turned off:** No † in the list, no status filter.

## Postconditions

* Details and tags are saved with the character.
