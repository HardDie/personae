# 17. Local graph and family tree

* **Status:** Accepted
* **Date:** 2026-12-11
* **Authors:** @HardDie

---

## Context

1. Readers want to see relations as a picture (ideas 12).
2. Phase 9 is split.
   1. 9a: a local graph of one entry and a family tree.
   2. 9b: the full universe graph with zoom, pan and filters; later.
3. Relations live in one table; groups colour the lines ([008](008-relations.md)).
4. Links join people to places, groups and items ([011](011-entry-kinds-and-links.md)).
5. The app must start fast and work offline ([001](001-static-pwa-stack.md)).
6. The main screen is a 390 px phone, light and night ([014](014-look-and-feel.md)).
7. axe runs on every screen with no rule off ([015](015-reading-mode-wake-lock-a11y.md)).

## Considered options

1. **Cytoscape.js, loaded on first use**
   1. Won. Ready layouts: rings, force, preset positions.
   2. Pinch, pan and tap work on touch out of the box.
   3. One dependency, no plugins; 9b needs the same library.
   4. 442 kB minified, 140 kB gzipped, in its own chunk.
2. **Plain SVG drawn by hand**
   1. Lost. Layouts, zoom and pan would be ours to write.
   2. Only worth it if Cytoscape failed on a phone; it did not.
3. **Cytoscape in the main bundle**
   1. Lost. Every launch would pay for a screen few open.
4. **Graph inside the card**
   1. Lost. A small canvas on a long card; pan fights page scroll.
5. **A screen per view, opened from the card**
   1. Won. Full width, one job each; Back returns to the card.
6. **Depth toggle: 1 or 2 steps**
   1. Lost. Tried and shown to the author; 2 steps got crowded at 390 px.
   2. Kept to 1 step: tap a neighbour, then open its graph.
7. **Text list as a screen reader alternative**
   1. Lost. The author chose to draw only the canvas.
   2. The chips on the card already list the same relations.

## Decision

Use options 1 and 5, one step deep.

1. Domain, pure and tested.
   1. `src/domain/graph.ts`: `localGraph` builds nodes and lines.
   2. `src/domain/familyTree.ts`: members, generations and x per row.
   3. Both skip deleted entries and relations to them.
   4. The work scope is ignored: every relation shows.
2. Routes.
   1. `#/entry/<id>/graph`: local graph of any entry.
   2. `#/entry/<id>/tree`: family tree of a character.
   3. Back returns to the card; tapping a node opens its card.
3. Links on the card, right of the "Relations" heading.
   1. "Graph" when the entry has any relation.
   2. "Family tree" only for a character with family.
   3. Family: a live family-group relation to a live character.
4. Local graph.
   1. The centre, its neighbours, and lines among the neighbours too.
   2. All kinds; other kinds are squares with the kind word below.
   3. Concentric layout; neighbours walk the ring by group, then name.
   4. The line word describes the far end, from the centre.
   5. Between two neighbours the record's `toId` is the near end.
   6. Words come from `$t.role`, so they are gendered and translated.
   7. Lines among neighbours are thin, faint and carry no word.
      1. Their words read from another entry and cluttered busy graphs.
5. Family tree.
   1. Characters only; two generations up and two down.
   2. Ancestors via `parent`, `grandparent`; descendants via `child`, `grandchild`.
   3. Children of ancestors join: siblings, aunts, uncles.
   4. Spouses and siblings of each of them join the row.
   5. Other family of the centre joins at its generation: cousins, in-laws.
   6. The centre's row: cousins, siblings with the centre by name, in-laws.
   7. Spouses sit side by side; other rows sit over or under their kin.
   8. A sibling line is skipped when a shared parent already joins them.
   9. Positions are preset; parent lines are "taxi" lines down.
6. Colours.
   1. Tokens `--rel-family`, `--rel-friendly`, `--rel-hostile`, `--rel-other`, `--rel-link`.
   2. Light and night values; each 4:1 or more on paper.
   3. Foes are dashed and links dotted, so colour is not the only cue.
   4. Styles read the CSS variables; a theme change restyles the canvas.
   5. A legend lists the groups drawn.
7. Loading.
   1. `GraphCanvas.svelte` imports `cytoscape` dynamically.
   2. Vite puts it in its own chunk; the service worker precaches it.
   3. The main bundle grew by 16 kB (5 kB gzipped) for the screens.
8. Phone fit.
   1. The graph canvas is about square; the tree is as tall as its rows.
   2. Fit first; below 0.6 zoom, zoom to 0.6 around the centre.
   3. Then pan so no side shows empty paper while the other is cut.
   4. Pinch and drag move the view; nodes cannot be dragged.
9. Accessibility.
   1. The canvas has `role="img"` and a translated label.
   2. No text alternative; axe passes with no rule disabled.

## Consequences

### Positive

1. Families and allies read at a glance on a phone.
2. Launch speed is unchanged; the graph works offline.
3. Phase 9b can reuse the canvas, styles and colours.

### Negative and risks

1. 440 KiB more in the offline cache.
2. Screen reader users get only the label; the card's chips remain.
3. Wide families need panning at 390 px.
4. Busy graphs cross lines; labels can overlap.

### Neutral

1. No Dexie version and no backup change.
2. Phase 9b, the full series graph: [018](018-series-graph.md).
