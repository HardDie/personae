# UC-08: Backup reminder

**Module:** `src/ui/BackupReminder.svelte`, `src/domain/reminder.ts`
**Status:** Implemented
**Actors:** Reader
**Goal:** The reader does not forget to back up
**Preconditions:** The home screen is open

## Main scenario (happy path)

1. There are changes newer than the last backup.
2. The last backup is 14 or more days old.
3. The home screen shows "Last backup was N days ago. Back up now ›".
4. The reader taps it; Settings opens.

## Alternative scenarios and errors

* **2a. Never backed up:** Counted from the oldest character; text says "no backup yet".
* **1a. No changes since the last backup:** No reminder.
* **1b. No characters:** No reminder.

## Postconditions

* After a backup (UC-06) the reminder hides.
