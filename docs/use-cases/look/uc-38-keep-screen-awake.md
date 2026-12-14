# UC-38: Keep the screen awake

**Module:** `src/ui/Settings.svelte`, `src/ui/App.svelte`, `src/pwa/wakeLock.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The phone screen does not sleep while reading
**Preconditions:** The browser supports Screen Wake Lock

## Main scenario (happy path)

1. The reader opens Settings.
2. The reader checks **Keep screen awake**.
3. The reader turns reading mode on (UC-37).
4. The screen stays on while reading mode is on.
5. The reader switches to another app and back.
6. The screen stays on again.

## Alternative scenarios and errors

* **1a. Browser without Wake Lock:** The checkbox is not shown.
* **2a. Unchecked:** The screen sleeps as usual.
* **3a. The phone refuses (low battery):** The screen sleeps as usual.
* **4a. Reading mode is off:** The screen sleeps as usual.
* **4b. Reading mode goes off:** The lock is released.
* **6a. App reopened later:** The choice is kept.
  * Reading mode starts off; the screen sleeps until it is on.
* **2b. Installed on iPhone before iOS 18.4:** A hint shows under the checkbox.
  * The phone grants the lock but still sleeps (WebKit bug 254545).
  * The hint says to update iOS or open the app in Safari.

## Postconditions

* The choice is saved on this device only.
* Backups do not carry it.
