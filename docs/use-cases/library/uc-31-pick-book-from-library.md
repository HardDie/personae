# UC-31: Pick a book from the library

**Module:** `src/ui/Library.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** One tap on a book shows its characters
**Preconditions:** The library has at least one work

## Main scenario (happy path)

1. The reader taps "Reading now: <title>" on the home screen.
2. The library lists the works.
3. The reader taps a work's line.
4. It becomes the work being read.
5. Home opens with its series' characters.

## Alternative scenarios and errors

* **3a. Edit:** The pencil on the right opens the work's screen.
  * Its label is "Edit <title>".
  * Reading now does not change.
* **4a. Status:** The work keeps its reading status (UC-34).

## Postconditions

* This device remembers the work being read.
