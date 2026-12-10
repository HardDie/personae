# UC-06: Back up data

**Module:** `src/ui/Settings.svelte`, `src/domain/backup.ts`, `src/pwa/share.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** A backup file is outside the app, e.g. in Telegram
**Preconditions:** Settings is open

## Main scenario (happy path)

1. The reader taps **Send backup…**.
2. The phone's share sheet opens with `personae-backup-YYYY-MM-DD.txt`.
3. The reader picks Telegram "Saved Messages" (or WhatsApp, AirDrop, e-mail).
4. The app shows "Backup made." and "Last backup: today".

## Alternative scenarios and errors

* **1a. No file sharing (most desktops):** Only **Save backup file** is shown.
  * The browser downloads `personae-backup-YYYY-MM-DD.json`.
* **3a. Reader closes the share sheet:** Nothing changes; no backup is recorded.
* **3b. Share fails:** The app shows "Could not share" with the reason.

## Postconditions

* `lastBackupAt` is set to now.
* The backup reminder hides.
