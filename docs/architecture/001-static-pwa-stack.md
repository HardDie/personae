# 1. Static PWA stack on GitHub Pages

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. The app must install on Android and iOS phones.
2. Hosting is GitHub Pages: static files only.
3. The project follows KISS; small bundle, few dependencies.

## Considered options

1. **Vite + Svelte + TypeScript + vite-plugin-pwa**
   1. Won. Small bundle, little boilerplate, mature PWA plugin.
2. **Vite + React**
   1. Lost. Bigger runtime, more boilerplate.
3. **Vanilla TypeScript**
   1. Lost. Hand-written DOM updates grow complex fast.
4. **Native apps**
   1. Lost. Two codebases and store publishing.

## Decision

Use option 1.

1. Svelte 5 with runes.
2. vite-plugin-pwa in `prompt` mode; the user taps Reload to update.
3. The service worker checks for updates when the app returns to the foreground.
4. Hash routing, because GitHub Pages has no SPA fallback.
5. Base path from `BASE_PATH`; CI sets it to `/<repo>/`.
6. Version = `package.json` version + `+<CI run number>`.
7. CI: check, test, build, deploy on push to `main`.
8. Icons are rendered from `assets/icon.svg` by `scripts/icons.sh`.
9. mise pins Node and runs tasks, locally and in CI.
   1. CI: `jdx/mise-action@v4`, then `mise run ci` and `mise run build`.
   2. Tasks wrap npm scripts; npm alone still works.
10. Own service worker `src/sw.ts` in `injectManifest` mode.
    1. Precache, offline and the update prompt as before.
    2. It adds the Android share target; see [020](020-service-worker-share-target.md).

## Consequences

### Positive

1. One codebase for all phones.
2. Free hosting; deploy on every push.
3. Works offline after the first visit.

### Negative and risks

1. iOS lacks an install prompt; users follow a hint.
2. iOS ignores parts of the manifest; extra meta tags needed.
3. Web apps cannot block other apps or notifications.

### Neutral

1. URLs look like `#/entry/<id>`.
