# UC-01: Install the app

**Module:** `src/pwa`, `src/ui/InstallBanner.svelte`
**Status:** Implemented
**Actors:** Reader
**Goal:** Personae is on the home screen and runs standalone
**Preconditions:** The app is open in a phone browser, not installed

## Main scenario (happy path)

1. The reader opens the app in Chrome on Android.
2. The app shows a banner: install, so data is safe.
3. The reader taps **Install**.
4. The browser installs the app with the Cameo icon.

## Alternative scenarios and errors

* **1a. iPhone (Safari):** The banner shows "Share → Add to Home Screen".
* **1b. Browser without install prompt:** The banner points to the browser menu.
* **3a. Reader taps Later:** The banner hides until the next session.
* **3b. Reader never installs:** The app still works; only the warning stays.
* **4a. iPhone launch:** A paper splash with the cameo shows while it loads.
  * Portrait only; landscape and iPad show a plain screen.

## Postconditions

* The app opens without browser UI.
* The banner is not shown in the installed app.
