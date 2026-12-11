# UC-38: Keep the screen awake

**Module:** `src/ui/Settings.svelte`, `src/pwa/wakeLock.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The phone screen does not sleep while the app is open
**Preconditions:** The browser supports Screen Wake Lock

## Main scenario (happy path)

1. The reader opens Settings.
2. The reader checks **Keep screen awake**.
3. The screen stays on while the app is open.
4. The reader switches to another app and back.
5. The screen stays on again.

## Alternative scenarios and errors

* **1a. Browser without Wake Lock:** The checkbox is not shown.
* **2a. Unchecked:** The screen sleeps as usual.
* **3a. The phone refuses (low battery):** The screen sleeps as usual.
* **5a. App reopened later:** The choice is kept; the screen stays on.

## Postconditions

* The choice is saved on this device only.
* Backups do not carry it.
