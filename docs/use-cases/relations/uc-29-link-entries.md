# UC-29: Link a character to a place, group or item

**Module:** `src/ui/RelationPicker.svelte`, `src/domain/relationTypes.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** "Arya lives in Winterfell" is saved and shows on both cards
**Preconditions:** A card is open

## Main scenario (happy path)

1. The reader taps **Relate** on Arya's card.
2. The picker shows a **Links · Arya…** group.
3. The reader taps **Lives in**.
4. The search reads "Find or add a place…".
5. The reader picks Winterfell; it is marked "place".
6. Arya's card shows "Lives in · Winterfell".
7. Winterfell's card shows "Home of · Arya".

## Alternative scenarios and errors

* **2a. Card is not a character:** Links come first.
  * The title reads "How is Winterfell linked?".
* **3a. Other links:** Member of, Has member, Owns, Owned by.
  * Also Located in and Contains.
* **5a. Name not found:** The reader taps **Add place "Name"**.
  * Member of makes a group; Owns makes an item.
  * Lives in and Located in make a place.
  * Other types make a character.
* **6a. Edit:** The chip's pencil lists links by the card's own words.
* **5c. Typing a name:** The results scroll to the top, like on Home.
  * The back link and the chosen type scroll out of view.
  * Clearing the field brings them back.

## Postconditions

* One relation record of group `link` joins both entries.
