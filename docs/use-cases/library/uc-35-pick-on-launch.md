# UC-35: Choose the book on launch

**Module:** `src/ui/App.svelte`, `src/ui/ReadingPicker.svelte`, `src/domain/readingStatus.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Home opens on the book the reader is on right now
**Preconditions:** Two or more live works have status Reading (UC-34)

## Main scenario (happy path)

1. The reader opens the app fresh (page load) on Home.
2. The app asks "What are you reading now?".
3. It lists the Reading works; the last one read is first, marked "last read".
4. The reader taps one.
5. It becomes "reading now"; Home opens with its characters.

## Alternative scenarios and errors

* **1a. Resume from background:** No question; the app stays where it was.
* **1b. Launch on a deep link (e.g. a character):** No question, not even on Home later.
* **1c. One Reading work or none:** No question; Home opens at once.
* **1d. Empty library:** The welcome screen shows (UC-27).
* **1e. Reading mode is on (UC-37):** No question; Home opens on the current book.
* **4a. Reader taps "Open the library":** The library opens; any work can be picked there.

## Postconditions

* This device remembers the chosen work.
* Statuses do not change.
