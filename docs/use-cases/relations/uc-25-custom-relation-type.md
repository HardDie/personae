# UC-25: Use a custom relation type

**Module:** `src/ui/RelationPicker.svelte`, `src/domain/relation.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A relation the built-in list lacks is saved in its own words
**Preconditions:** The relation picker is open

## Main scenario (happy path)

1. The reader taps **Custom type…**.
2. The reader types what the other one is: "liege".
3. Optionally, what this character is to them: "sworn sword".
4. The reader taps **Next** and picks the character as in [UC-23](uc-23-relate-characters.md).
5. Brienne's card shows "Liege · Catelyn".
6. Catelyn's card shows "Sworn sword · Brienne".

## Alternative scenarios and errors

* **2a. Words used before in the series:** They are suggested.
* **3a. Left empty:** The same word shows on both cards.
* **4a. Empty word:** **Next** is disabled.
* **5a. Edit later:** The chip editor has "Custom…" with both words.
* **1a. Type used before in the series:** It shows as a chip under "Your own".
  * Both ways: "Liege ↔ sworn sword" and "Sworn sword ↔ liege".
  * One tap picks both words; the reader goes on at step 4.

## Postconditions

* The words are stored on the relation; they are not gendered.
