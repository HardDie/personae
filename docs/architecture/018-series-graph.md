# 18. Series graph

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Readers want the whole cast as one picture (ideas 12.2.3).
2. Phase 9a drew one entry's ties and a family tree ([017](017-local-graph-and-family-tree.md)).
3. Cytoscape is already loaded on first use, in its own chunk.
4. A series can hold many books; the reader is usually in one of them.
5. The screen is a 390 px phone; a long series has about 200 entries.
6. axe runs on every screen with no rule off ([015](015-reading-mode-wake-lock-a11y.md)).

## Considered options

1. **Built-in `cose` force layout**
   1. Won. No new dependency; 200 entries look fine.
   2. Cooling 0.95 instead of 0.99: half the time, the same look.
   3. 200 entries, 290 lines: about 0.4 s on a laptop, 0.5 s at 4× CPU slowdown.
2. **`fcose` extension**
   1. Lost. Two more packages; `cose` was good enough.
   2. Tried again in phase 15; `cose` stays.
   3. Set: 200 entries, 290 lines; and a Stark family, 14 entries.
   4. Same start spiral, `randomize: false`; both give the same picture each time.
   5. 200 entries, laptop: `cose` 128 ms, `fcose` 83 ms.
   6. 200 entries, 4× CPU slowdown: `cose` 499 ms, `fcose` 341 ms.
   7. Stark family: both under 10 ms.
   8. Look: no clear winner; label overlaps 27 vs 26 after tuning.
   9. `fcose` with `cose`-like settings had 65 overlaps.
   10. On the Stark family `cose` crossed fewer lines.
   11. Cost: a 122 kB chunk (33 kB gzipped), +23% on the graph code.
   12. Three packages: `cytoscape-fcose`, `cose-base`, `layout-base`; no types.
   13. 0.15 s saved on a slow phone does not pay for that.
3. **Saved node positions**
   1. Lost. A fixed start makes the same picture every time.
4. **Tap opens the card at once, as on the local graph**
   1. Lost. In a crowd a tap should first show the ties.
5. **Words on every line**
   1. Lost. Unreadable with many lines; only the picked node's lines get words.
6. **Fullscreen API**
   1. Lost. iPhone Safari lacks it; a CSS overlay works everywhere.

## Decision

Use options 1, 3 (no saving) and a CSS full screen.

1. Domain, pure and tested.
   1. `src/domain/universeGraph.ts`: nodes, lines and line count per node.
   2. Live entries only; entries without relations are drawn too.
   3. Lines join two drawn entries; self lines are skipped.
2. Scope: one book or the whole series.
   1. A switch "This book / Whole series"; the book read now first.
   2. One book: entries whose appearances include it.
   3. This is the Home list's work filter rule.
   4. No switch when the series has one book, or none is read now.
3. Filter.
   1. A "Filter" button opens chips: line groups, then kinds.
   2. A hidden kind drops its entries and their lines.
   3. A hidden group drops lines only; the entries stay.
   4. Kind chips show only when two or more kinds are present.
   5. All kinds and all groups show by default; nothing hides the cast.
   6. Scope and filter stay in memory; a relaunch resets them.
4. Route and entry point.
   1. `#/universe/<id>/graph`; full screen adds `/full`.
   2. A "Graph" link in Home's list controls, next to "Add many".
   3. Shown when two live entries of the series are related.
   4. Reading mode hides it with the other list controls.
5. Drawing.
   1. Nodes start on a spiral by name; `cose` then runs once.
   2. More lines make a larger node and a larger name, up to 6 lines.
   3. Names under about 6 CSS px are not drawn; zoom in to read.
   4. No words on lines; colours and styles as in 017.
   5. A dead character gets † when the series shows the status field.
6. Tap.
   1. A node lights up with its neighbours; the rest fades.
   2. Its own lines get words read from it, as on its card.
   3. A bar shows its name, "Open card ›" and "Graph ›".
   4. "Graph ›" shows only when the entry has a relation.
   5. A tap on empty paper clears it.
7. Size and full screen.
   1. The canvas fills the screen below the controls.
   2. "Fit" shows the whole drawing again.
   3. Full screen covers the app with the canvas, "Fit" and "Exit".
   4. Exit by the button, Escape or the browser's Back.
8. Empty states.
   1. No entries in the scope: "No entries yet."
   2. All hidden by the filter: "Nothing matches the filter."

## Consequences

### Positive

1. The whole cast at a glance; works offline.
2. No new dependency; the main bundle grew by 14 kB (4 kB gzipped).

### Negative and risks

1. `cose` blocks the page while it runs; a slow phone may pause for about a second.
2. A random cast of 200 is a hairball; zoom and filters are the way in.
3. Screen reader users get only the canvas label.

### Neutral

1. No Dexie version and no backup change.
2. The local graph keeps tap-to-open.
