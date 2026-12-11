# 15. Reading mode, wake lock, splash and a11y audit

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. While reading, Home has too much on it (ideas 17.2.5).
   1. The reader needs the book, the find field and Recent.
2. The phone screen sleeps while the reader looks at a card (ideas 17.4).
3. iOS shows a white flash on launch without splash images (ideas 18.2.2).
4. Accessibility had no check in CI (ideas 18.8, 18.10).

## Considered options

1. **Reading mode flag in the IndexedDB `settings` table**
   1. Won. Device state, like the list sort; not in backups.
   2. Home waits for the flag, so the full list never flashes.
2. **Reading mode in `localStorage`**
   1. Lost. Only the theme needs a read before first paint.
3. **Reading mode as a separate route**
   1. Lost. A second Home to keep in step.
4. **Keep-awake via the Screen Wake Lock API**
   1. Won. Standard; Chrome and Safari 16.4+ have it.
5. **Keep-awake via a looping silent video (NoSleep.js)**
   1. Lost. A hack, battery-hungry, one more dependency.
6. **Splash: portrait iPhones, light only**
   1. Won. Covers how the app is used; 11 files, 1.1 MB.
7. **Splash: every iPad, landscape and night**
   1. Lost. Four times the files for rare cases.
8. **Accessibility: axe in Playwright e2e**
   1. Won. Runs in the existing `mise run ci`; no new runner.
9. **Accessibility: Lighthouse CI**
   1. Lost. A second browser run and a server step for one score.

## Decision

Use options 1, 4, 6 and 8.

1. Reading mode.
   1. A book button on the "Reading now" row; `aria-pressed`.
   2. Hides tabs, sort, filter, "Add many" and the full list.
   3. Search results still show; new entries are characters.
   4. A filter does not apply while hidden.
   5. Without a current book the mode is off: its button lives there.
   6. Key `readingMode` in `settings`; `repo.getFlag` and `setFlag`.
2. Keep screen awake.
   1. Settings checkbox, off by default; key `keepAwake` in `settings`.
   2. `src/pwa/wakeLock.ts` holds the lock while visible.
   3. The browser drops it when hidden; it is asked for again on `visibilitychange`.
   4. A refused request is ignored.
   5. Hidden where `navigator.wakeLock` is missing.
3. Splash screens.
   1. `scripts/icons.sh` draws them with ImageMagick into `public/splash/`.
   2. Paper `#f4ecd8`, the cameo without its square, a third of the width.
   3. One `apple-touch-startup-image` link per size in `index.html`.
   4. Not precached: `globIgnores` in `vite.config.ts`.
   5. A unit test checks links, files and pixel sizes agree.
4. Accessibility audit.
   1. `@axe-core/playwright`, tags WCAG 2.0, 2.1 and 2.2 A and AA.
   2. `e2e/a11y.spec.ts`: welcome, home, reading mode, card, relate, add many.
   3. Also library, book, settings, trash and the launch picker.
   4. Each screen in light and night.
   5. No rule is disabled.
   6. Also the graph and the family tree; see [017](017-local-graph-and-family-tree.md).
5. Manual pass.
   1. Links and buttons share a gilt `:focus-visible` ring.
   2. Tag remove and Recent chips grew to 45 px.
   3. The card's kind marker lost its opacity: it failed contrast.
   4. Card hints were shortened; an e2e test keeps them inside 390 px.

## Consequences

### Positive

1. A calm Home while reading, one tap away.
2. The screen stays on for long sessions, only when asked.
3. No white flash when the iPhone app starts.
4. Contrast, labels and roles are checked on every CI run.

### Negative and risks

1. Keep-awake costs battery; the hint says so.
2. A new iPhone size shows a plain screen until a size is added.
3. axe cannot judge focus order or screen reader wording.

### Neutral

1. Splash images add 1.1 MB to the repo, not to the offline cache.
2. Reading mode and keep-awake are not in backups.
