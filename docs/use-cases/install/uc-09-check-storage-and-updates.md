# UC-09: Check storage and updates

**Module:** `src/ui/Settings.svelte`, `src/storage/persist.ts`, `src/pwa/update.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader knows the data is protected and the app is current
**Preconditions:** Settings is open

## Main scenario (happy path)

1. Settings shows the storage state: protected or not.
2. Settings shows the app version.
3. The reader taps **Check for updates**.
4. A new version is found; the button becomes **Reload to update**.

## Alternative scenarios and errors

* **1a. Not protected:** The text advises installing and making backups.
* **1b. Browser does not report it:** The text advises backups.
* **4a. No new version:** "No new version found."
* **4b. Offline or dev build:** "Cannot check now."

## Postconditions

* After reload the new version runs (UC-02).
