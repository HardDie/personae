# UC-11: Switch what I am reading

**Module:** `src/ui/WorkCard.svelte`, `src/ui/Home.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** Home shows the characters of the book or show being read
**Preconditions:** The library has two or more works

## Main scenario (happy path)

1. The reader taps "Reading now: <title>" on the home screen.
2. The library opens; the reader taps another work.
3. That work becomes the one being read; see [UC-31](uc-31-pick-book-from-library.md).
4. Home opens with that work and its series' characters.

## Alternative scenarios and errors

* **3a. From the work's screen:** The pencil opens it.
  * **I am reading this now** does the same.
  * A work already being read says "Reading now".
* **4a. The chosen work was deleted:** The oldest work is used.
* **1a. Fresh launch with two or more Reading works:** The app asks first (UC-35).
* **3b. Status:** Switching does not change any work's status (UC-34).

## Postconditions

* This device remembers the choice.
