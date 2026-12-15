# 7. Bottom bars and the on-screen keyboard

* **Status:** Accepted
* **Date:** 2026-12-10
* **Authors:** @HardDie

---

## Context

1. The app is used with one hand while holding a book.
2. Main actions must be within thumb reach (16.9).
3. A fixed bottom bar must stay above the on-screen keyboard.
4. Android Chrome and iOS Safari treat the keyboard differently.

## Considered options

1. **Fixed bottom bar + viewport meta + `visualViewport` fallback**
   1. Won. Works on both platforms; no dependency.
2. **Search field at the top, floating "+" button**
   1. Lost. Typing still needs a reach to the top.
3. **Bottom tab bar**
   1. Lost. More screens than the app needs now.

## Decision

Use option 1.

1. `BottomBar.svelte` is a fixed bar at the bottom of the screen.
   1. Home: the find/add field and the "Add" button.
   2. Card: "Relate" and "Add note"; the note box opens in the bar.
   3. Add many: the "Add N characters" button.
   4. Relation picker: the find/add field for the other character.
2. The bar publishes its height as `--bar-height`.
   1. The page pads its bottom by it.
   2. The toast sits above it.
3. Android: viewport meta `interactive-widget=resizes-content`.
   1. The page shrinks above the keyboard; the bar follows.
4. iOS: `src/ui/keyboard.ts` watches `visualViewport`.
   1. The covered part becomes `--keyboard`; the bar uses it as `bottom`.
   2. Under 80 px or zoomed in counts as no keyboard.
   3. `html[data-keyboard]` drops the safe-area gap under the bar.
   4. Window `scroll` events update it too.
   5. While a text field has focus, it is re-read every frame.
   6. Reason: iOS may skip `visualViewport` events when the page scrolls.
5. Opening the note box renders and focuses in the same tap.
   1. iOS shows the keyboard only for a focus inside a tap.

## Consequences

### Positive

1. Find, add and note are one thumb tap away.
2. One component for every bottom bar.

### Negative and risks

1. iOS keyboard handling is checked on device, not in e2e.
2. The bar takes about 60 px of screen height.

### Neutral

1. Desktop layouts show the same bar.
