# UC-07: Import a backup

**Module:** `src/ui/Settings.svelte`, `src/domain/backup.ts`, `src/domain/merge.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** Data from a backup file is on this device
**Preconditions:** A backup file is in Files / Downloads; Settings is open

## Main scenario (happy path)

1. The reader taps **Choose backup file…** and picks the file.
2. The app shows the backup date and the number of characters.
3. The reader taps **Merge**.
4. New records are added; for known ones the newer version wins.
5. The app shows counts: new, updated, already up to date.

## Alternative scenarios and errors

* **1a. iPhone, file in Telegram:** Tap the file → Save to Files, then step 1.
* **2a. Not a Personae file or damaged:** The app explains; nothing changes.
* **2b. Backup from a newer app version:** The app asks to update first.
* **3a. Reader taps Replace all:** After a confirm, all data is replaced by the backup.
* **3b. Reader taps Cancel:** Nothing changes.
* **4a. Write fails:** "Import failed, nothing was changed."
* **4b. Backup made before reading status:** Its works come in as New.
  * If then no work is Reading, the current one becomes Reading.
* **3c. Replace all keeps a copy:** The data before the import can be restored (UC-45).
* **1b. Android, file in a messenger:** Share it to Personae instead (UC-47).
* **1c. iPhone or iPad:** Settings shows the Files hint under Import.

## Postconditions

* Imported characters appear in the list.
