# UC-51: Fullscreen while reading

**Module:** `src/ui/Home.svelte`, `src/pwa/fullscreen.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The phone's status and navigation bars hide while reading
**Preconditions:** A book is being read; the browser has the Fullscreen API

## Main scenario (happy path)

1. The reader taps the reading mode button on Home.
2. Reading mode turns on.
3. The page goes fullscreen; the phone's bars hide.
4. The reader opens a card and comes back.
5. The page stays fullscreen.
6. The reader taps the reading mode button again.
7. Reading mode turns off; the bars come back.

## Alternative scenarios and errors

* **3a. The browser refuses:** The bars stay; nothing else changes.
* **3b. No Fullscreen API (iPhone):** The bars stay; no new button shows.
* **5a. The reader swipes the bars back or presses Back or Esc:**
  * Fullscreen ends; reading mode and keep-awake stay on.
  * A fullscreen button shows next to the reading mode button.
  * A tap on it goes fullscreen again.
* **5b. The app is closed and opened again:**
  * Reading mode is on, but the browser needs a tap.
  * The fullscreen button shows; a tap goes fullscreen.

## Postconditions

* Fullscreen is not saved; it follows reading mode and taps.
