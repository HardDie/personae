# UC-02: Update the app

**Module:** `src/pwa/update.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader runs the newest version
**Preconditions:** A new version is deployed to GitHub Pages

## Main scenario (happy path)

1. The reader opens the app or returns to it.
2. The service worker checks for a new version.
3. The new version downloads in the background.
4. The app shows "A new version is ready" with **Reload**.
5. The reader taps **Reload**; the new version starts.

## Alternative scenarios and errors

* **2a. Offline:** No check; the app keeps working on the current version.
* **5a. Reader ignores the banner:** The new version starts on the next full launch.

## Postconditions

* The footer shows the new version number.
* Data is untouched.
