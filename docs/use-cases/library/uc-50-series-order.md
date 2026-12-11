# UC-50: Choose the order of a series

**Module:** `src/ui/Library.svelte`, `src/domain/library.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The books of a series are listed by release year or in story order
**Preconditions:** The series has two or more books or shows

## Main scenario (happy path)

1. The reader opens the Library.
2. The series heading has a switch: "By year" / "By story".
3. "By year" is on at first.
4. The reader taps "By story".
5. The books of the series line up by their story number.
6. "Appears in", "First seen", Home's filter by book and relation scopes use the same order.

## Alternative scenarios and errors

* **2a. One-book series:** No switch.
* **3a. By year:** Books with a year come first, oldest first.
  * Books without a year follow, in the order added.
* **5a. Some books have no story number:** They follow the numbered ones.
  * Among them: by year, then the order added.
* **5b. No book has a year or a number:** The order added, as before.
* **5c. Two books share a number:** The older release comes first.

## Postconditions

* The choice is saved with the series and travels in backups.
