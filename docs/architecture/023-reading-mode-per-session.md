# 23. Reading mode lasts one session

* **Status:** Accepted
* **Date:** 2026-12-14
* **Authors:** @HardDie

---

## Context

1. ADR [015](015-reading-mode-wake-lock-a11y.md) stored reading mode on the device.
   1. A fresh start opened Home in reading mode again.
2. Reading mode now locks the book and hides Settings.
   1. A stuck mode after a relaunch hides too much.
3. The author wants it off on every fresh start.

## Considered options

1. **In-memory Svelte store**
   1. Won. Lives while the page lives; no storage, no upgrade.
2. **`sessionStorage`**
   1. Lost. Survives a reload, so a reload would not turn it off.
3. **Keep the stored flag, clear it at launch**
   1. Lost. A write per launch for the same result.

## Decision

Use option 1.

1. `src/ui/readingMode.ts` holds a `writable(false)`.
   1. Home toggles it; the header reads it.
   2. It survives hash navigation between screens.
2. A reload or relaunch starts with reading mode off.
   1. The launch picker asks as usual (UC-35).
   2. Fullscreen is off too; the reader taps reading mode again.
3. `READING_MODE` is gone from `repo.ts`.
   1. `DeviceFlag` keeps only `keepAwake`.
   2. A `readingMode` row left in `settings` is ignored.

## Consequences

### Positive

1. A fresh start always shows the full Home and Settings.
2. No stored state to migrate or back up.

### Negative and risks

1. A reader who closes the app mid-chapter taps the book button again.
2. Android may kill a backgrounded app; that counts as a fresh start.

### Neutral

1. Old devices keep an unused `readingMode` row in `settings`.
