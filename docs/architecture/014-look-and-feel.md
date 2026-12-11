# 14. Palette, book font and theme switch

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. The app should feel like a book (ideas 15).
2. Phase 0 shipped a draft "Paper & Ink" palette.
3. Fonts came from the device; Android has none of the listed serifs.
4. Night theme followed only the phone setting.
5. Some colours were below WCAG contrast.
   1. Light gilt focus ring: 2.6:1.
   2. Night accent on deep paper: 4.1:1.
   3. Field borders: 1.4:1.

## Considered options

1. **Serif everywhere, self-hosted Literata**
   1. Won. Made for long reading; has Cyrillic; one font.
2. **Serif for text, phone sans for controls**
   1. Lost. Two looks; less of a book.
3. **Device fonts only**
   1. Lost. Looks different on every phone.
4. **Lora or Source Serif 4**
   1. Lost. Fine fonts; Literata reads best in body text.
5. **Theme in IndexedDB `settings`**
   1. Lost. Async read; the page would flash the wrong theme.
6. **Theme in `localStorage`, set by an inline script**
   1. Won. Read before the first paint.

## Decision

Use options 1 and 6.

1. Palette stays "Paper & Ink" with the oxblood accent.
   1. Tokens live in `src/app.css`.
   2. `--rule` is for dividers; `--edge` for field borders (3:1).
   3. Light `--gilt` is `#957543` (3:1); night accent `#cc7464`.
2. Font: Literata, Google Fonts build, SIL OFL.
   1. Variable weight 400–700, upright and italic.
   2. Latin and Cyrillic subsets, split by `unicode-range`.
   3. Files in `src/fonts/`; Vite hashes them; the service worker precaches them.
   4. 4 files, 122 200 bytes in total.
   5. Device serifs stay as fallbacks.
3. Theme choice: System, Light, Night.
   1. Logic: `src/domain/theme.ts`.
   2. Stored per device in `localStorage` key `personae-theme`.
   3. Not in backups; it is device state.
   4. An inline script in `index.html` sets `data-theme` before paint.
   5. `src/ui/theme.ts` applies changes and follows the phone on System.
   6. A unit test keeps the inline script in sync with the domain.
4. Night colours apply under `:root[data-theme='night']`.
   1. No `prefers-color-scheme` rule in CSS; the script resolves it.
5. Browser bar colour follows the theme.
   1. Light: oxblood `#7a2e2e`; night: night paper `#1e1a16`.
   2. The manifest keeps oxblood; it cannot switch.

## Consequences

### Positive

1. Same look on every phone, offline too.
2. No wrong-theme flash on launch.
3. Focus rings, links and field borders meet contrast rules.

### Negative and risks

1. 119 KiB more in the offline cache.
2. Literata is wider; hints must stay short to fit 390 px.
3. The page needs JavaScript to pick night colours.
   1. The app needs JavaScript anyway.
4. Blocked `localStorage` falls back to System each launch.

### Neutral

1. Greek, Vietnamese and extended Latin use device fonts.
