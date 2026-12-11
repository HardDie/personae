# UC-26: Choose card fields for a series

**Module:** `src/ui/WorkCard.svelte`, `src/ui/EntryCard.svelte`, `src/domain/cardFields.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Character cards show only the fields this book needs
**Preconditions:** A book or TV show exists

## Main scenario (happy path)

1. The reader opens a character card.
2. The card shows name, also known as, who is it, notes.
3. The reader taps "More fields…".
4. The book's screen opens at "Card fields".
5. The reader checks a field, e.g. Status.
6. The reader goes back; the card shows Status.

## Alternative scenarios and errors

* **3a. From the library:** The reader opens the book; same "Card fields".
* **5a. Series with two or more works:** The hint says it applies to all of them.
* **5b. Unchecking a field with data:** The field and its markers hide.
  * The data stays; checking it again shows it.
* **5c. A filter on a hidden field:** It is dropped (UC-19).
* **5d. "First seen" sort on a hidden field:** The list sorts by name.
* **1a. Old data or old backup:** Its series gets the default set.
* **5e. Reader taps "Enable all":** Every field is checked at once.
  * The button is disabled while all fields are on.

## Postconditions

* The set is saved on the series and travels in backups.
* Every card of the series shows the same fields.
