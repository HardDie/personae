# UC-20: Recently viewed characters

**Module:** `src/ui/Home.svelte`, `src/domain/recent.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader gets back to a character seen a moment ago
**Preconditions:** The reader has opened at least one card

## Main scenario (happy path)

1. The reader opens a character card.
2. The app marks it as viewed now.
3. On the home screen, "Recent" shows the last 5 viewed, newest first.
4. The reader taps one; its card opens.

## Alternative scenarios and errors

* **3a. Search typed:** The strip is hidden.
* **3b. Deleted or from another series:** Not shown.
* **3c. Reading mode:** The strip stays; the full list is hidden (UC-37).

## Postconditions

* The list is device state; it is not in backups.
