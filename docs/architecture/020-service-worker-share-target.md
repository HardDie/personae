# 20. Own service worker and the Android share target

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Backups travel through messengers ([003](003-backup-file-and-merge.md)).
2. On Android a file could be shared straight to Personae (ideas 18.12.2).
   1. The manifest's `share_target` makes the app a share target.
   2. Files come as a `multipart/form-data` POST to an action URL.
3. GitHub Pages serves static files; it cannot take a POST.
   1. Only the service worker can catch it.
4. vite-plugin-pwa built the worker in `generateSW` mode.
   1. That mode allows no own `fetch` handler for a POST.
5. The worker must keep doing what it did.
   1. Precache every built file, the lazy Cytoscape chunk too.
   2. Clean old caches; open `index.html` for any page.
   3. Skip the splash screens ([015](015-reading-mode-wake-lock-a11y.md)).
   4. Wait for "Reload": `prompt` mode with `SKIP_WAITING` ([001](001-static-pwa-stack.md)).
6. iOS Safari has no Web Share Target and no File Handling API.

## Considered options

1. **`injectManifest` with an own worker `src/sw.ts`**
   1. Won. Workbox precache as before, plus a small share handler.
2. **`generateSW` with `importScripts` of a share handler**
   1. Lost. A second, hand-made file outside the build and its types.
3. **Share target with GET and the file text in the URL**
   1. Lost. GET carries no files; a backup is too big for a URL.
4. **Keep the shared file in IndexedDB**
   1. Lost. The worker would need Dexie or raw IndexedDB code.
   2. Cache Storage takes a `Response` in one line.
5. **Import at once, without a question**
   1. Lost. A wrong file must not change data without a tap.

## Decision

Use option 1.

1. Worker: `src/sw.ts`, built by vite-plugin-pwa (`injectManifest`).
   1. `precacheAndRoute(self.__WB_MANIFEST)`, `cleanupOutdatedCaches()`.
   2. `NavigationRoute` to `index.html`.
   3. `SKIP_WAITING` message calls `skipWaiting()`; no `clientsClaim`.
   4. Same `globPatterns` and `globIgnores` as before.
   5. Own `tsconfig.sw.json` with worker types; `npm run check` runs it.
2. Manifest `share_target`.
   1. Action `<base>share-target`, POST, `multipart/form-data`.
   2. One file field `backup`.
   3. Accepts `application/json`, `text/plain`, `.json`, `.txt`.
   4. Names live in `src/pwa/shareTarget.ts`; `vite.config.ts` reads them.
3. The worker on a share.
   1. Reads the form; keeps the file in cache `personae-share`.
   2. One file at a time; a newer share replaces it.
   3. Answers `303` to `<base>#/settings/shared`.
   4. A broken form is logged; the app still opens.
4. The app on `#/settings/shared`.
   1. Settings opens after `repo.open()` ([019](019-snapshot-before-upgrade.md)).
   2. It takes the file out of the cache; the file is then gone.
   3. The URL becomes `#/settings`; a reload looks for nothing.
   4. The file is read like a picked one: the import box shows.
   5. Merge, Replace all or Cancel; nothing imports without a tap.
   6. Replace all keeps the copy of 019 first.
   7. No file: "No file came with the share."
5. iOS: no share target.
   1. Settings shows an iPhone / iPad hint under Import.
   2. "Save the file to Files first, then choose it here."
6. Tests.
   1. Unit: `src/pwa/shareTarget.test.ts` with a fake cache.
   2. e2e `e2e/share.spec.ts` allows the worker.
   3. It posts a form to the action URL, as Android does.
   4. It checks offline launch and the precached Cytoscape chunk.

## Consequences

### Positive

1. Android: tap the file in Telegram, share to Personae, tap Merge.
2. The worker is our code; later needs fit in it.
3. Worker size about the same: 18.5 kB (6.3 kB gzipped), was 17.3 kB.

### Negative and risks

1. A missing `SKIP_WAITING` handler would break "Reload".
   1. Checked by hand in Chrome: old worker to new, new to newer.
2. Installed apps learn the share target only when Chrome updates the WebAPK.
   1. That can take a day; a reinstall is faster.
3. A POST with no active worker hits GitHub Pages and fails.
   1. Unlikely in an installed app.
4. Chrome, Edge and Samsung Internet on Android only.
5. A messenger may send an odd type; only a real phone tells.

### Neutral

1. No Dexie or backup version change.
2. The update banner and "Check for updates" code did not change.
