# UC-30: See and add the members of a group

**Module:** `src/ui/RelationChips.svelte`, `src/domain/relation.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** House Stark's card lists who belongs to it
**Preconditions:** An entry of kind group is open

## Main scenario (happy path)

1. The card shows a **Members** section under "Who is it".
2. The reader taps **Add member**.
3. The picker opens with "House Stark has member…" already set.
4. The reader picks Arya.
5. The card shows "Members (1)" and a chip "Arya".
6. Arya's card shows "Member of · House Stark".

## Alternative scenarios and errors

* **4a. Name not found:** **Add "Name"** makes a new character.
* **4b. Change:** The reader taps **Change** and picks another type.
* **5a. Other relations:** They stay in the Relations section.
* **6a. From Arya's card:** **Relate → Member of** gives the same result.

## Postconditions

* Each member is one `member-of` relation to the group.
