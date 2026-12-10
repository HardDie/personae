# UC-11: Switch what I am reading

**Module:** `src/ui/WorkCard.svelte`, `src/ui/Home.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** Home shows the characters of the book or show being read
**Preconditions:** The library has two or more works

## Main scenario (happy path)

1. The reader taps "Reading now: <title>" on the home screen.
2. The library opens; the reader taps another work.
3. The reader taps **I am reading this now**.
4. Home opens with that work and its series' characters.

## Alternative scenarios and errors

* **3a. The work is already being read:** The card says "Reading now".
* **4a. The chosen work was deleted:** The oldest work is used.

## Postconditions

* This device remembers the choice.
