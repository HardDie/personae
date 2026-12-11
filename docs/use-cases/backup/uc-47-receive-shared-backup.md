# UC-47: Receive a backup shared to Personae

**Module:** `src/sw.ts`, `src/pwa/shareTarget.ts`, `src/ui/Settings.svelte`
**Status:** Implemented
**Actors:** Reader on Android
**Goal:** A backup file from a messenger is imported without the Files step
**Preconditions:** Personae is installed on an Android phone; it was opened once

## Main scenario (happy path)

1. The reader taps a backup file in a messenger, e.g. Telegram.
2. The reader taps **Share** and picks **Personae**.
3. Personae opens on Settings.
4. The import box shows the backup date and the number of characters.
5. The reader taps **Merge**.
6. The app shows counts: new, updated, already up to date (UC-07).

## Alternative scenarios and errors

* **2a. Personae is not in the share list:** The file is not `.json` or `.txt`.
  * Or Chrome has not yet updated the installed app; reinstall it.
* **3a. No file came with the share:** "No file came with the share. Choose it here instead."
* **4a. Not a Personae file or damaged:** The app explains; nothing changes.
* **5a. Reader taps Replace all:** After a confirm, all data is replaced.
  * The data before it is kept as a copy (UC-45).
* **5b. Reader taps Cancel:** Nothing changes; the file is gone.
* **1b. iPhone or iPad:** No share target.
  * Settings → Import says: save the file to Files first, then choose it here.

## Postconditions

* Nothing is imported without a tap.
* The shared file is not kept after Settings took it.
