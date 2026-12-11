# UC-45: Restore the copy made before an update or import

**Module:** `src/ui/Settings.svelte`, `src/storage/snapshot.ts`, `src/domain/snapshot.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Data is back as it was before the last update or "Replace all"
**Preconditions:** An app update upgraded the database, or a "Replace all" import ran

## Main scenario (happy path)

1. A new app version starts on an older database.
2. Before the upgrade, the app keeps a copy of the data on the device.
3. The reader opens Settings.
4. The section **Copy before update** shows the date, the app version and the number of characters.
5. The reader taps **Restore** and confirms.
6. All data is replaced by the copy; the app says "Data restored from the copy."

## Alternative scenarios and errors

* **1a. "Replace all" import (UC-07):** The current data is copied first.
  * The section is called **Copy before import**.
* **1b. First launch or same version:** No copy; the section does not show.
* **1c. Merge import:** No copy is made.
* **2a. The copy cannot be written on update:** The app opens anyway, without a copy.
* **2b. The copy cannot be written on "Replace all":** The import fails; nothing changes.
* **2c. The database fails to open after the copy:** The error screen offers **Save as file**.
* **5a. Reader taps Save as file:** The copy downloads as `personae-before-update-YYYY-MM-DD.json`.
  * It imports later like any backup.
* **5b. Reader cancels the confirm:** Nothing changes.
* **6a. A newer copy is made later:** It replaces this one; only the latest is kept.
* **3a. The copy is 30 days old or more:** The section does not show.
  * The copy stays on the device.
  * The error screen of 2c still offers it.

## Postconditions

* The copy stays after Restore; restoring takes no new copy.
* Changes made after the copy are gone.
