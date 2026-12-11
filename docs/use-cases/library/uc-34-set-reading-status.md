# UC-34: Set the reading status of a book

**Module:** `src/ui/WorkCard.svelte`, `src/domain/readingStatus.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A book or show is marked Reading, Paused, Finished or New
**Preconditions:** The library has the work

## Main scenario (happy path)

1. The reader opens the library and taps the work's pencil.
2. The work's screen shows **Status**: Reading / Paused / Finished / New.
3. The reader taps one; it is saved at once.

## Alternative scenarios and errors

* **3a. The work is "reading now":** It stays "reading now" whatever the status.
* **3b. Reader picks the work in the library (UC-31):** Its status does not change.

## Postconditions

* The status is in the next backup and merges like other fields.
* Two or more Reading works make the next launch ask (UC-35).
