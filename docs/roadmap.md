# Roadmap

Built from [ideas.md](ideas.md). Numbers like (4.9) point to items there.

Rules for every phase:
- KISS: one module, one job, unit tests (14).
- Each phase ends with a working, deployed app.
- Data model changes ship with a DB migration and a test.

Status: ✅ done · 🚧 in progress · ⏳ planned · ⏸ postponed · ✖ won't do

---

## Phase 0 — Installable prototype ✅

Goal: install Personae on a phone and add characters.

1. ✅ Vite + Svelte + TypeScript + Dexie + vite-plugin-pwa (2.8).
2. ✅ Cameo icon: SVG source, PNG sizes, maskable, apple-touch-icon (15.5, 18.1, 18.2.1).
3. ✅ Manifest with `/personae/` base, standalone, theme colors (18.1).
4. ✅ Offline service worker; "new version ready → Reload" banner; check on resume (13.2).
5. ✅ Install banner: Android "Install" button, iOS "Add to Home Screen" hint; warn only (2.7).
6. ✅ `navigator.storage.persist()` on launch (3.5).
7. ✅ DB v1: universes, works, entries with UUID, `updatedAt`, soft delete (4.10, 4.11).
8. ✅ Implicit default universe + book (4.6).
9. ✅ One field to find or add a character (16.4).
10. ✅ Character card: name, aliases, summary, appearance, notes; autosave (16.7).
11. ✅ Delete with Undo toast (16.8).
12. ✅ Draft "Paper & Ink" palette, serif system fonts, night theme by system setting (15.3).
13. ✅ CI: type check, tests, build, deploy to GitHub Pages.

## Phase 1 — Data safety: export and import ✅

Goal: the user can never lose data.

1. ✅ Export all data to `personae-backup-YYYY-MM-DD.json` with schema version (10.2, 3.11).
2. ✅ Import: replace all, or merge by ID, newest `updatedAt` wins (10.4, 11.5).
3. ✅ Share the file via the share sheet: Telegram, WhatsApp, AirDrop (18.12).
4. ✅ Android share target: receive a file shared to Personae (18.12.2).
   1. Needs a custom service worker (`injectManifest` mode).
   2. Planned in Phase 14.
   3. Done in Phase 14; see [ADR 020](architecture/020-service-worker-share-target.md).
5. ✅ Settings screen: version, storage status, "Check for updates" (3.6, 13.3).
6. ✅ Backup reminder after 14 days without export (3.9).
7. ✅ DB migration framework + "snapshot before migration" (13.5).
   1. Deferred until the first data migration; v2 only added a table.
   2. v3 migrates data (editions, appearances); the snapshot step is still open.
   3. v4 only adds fields with empty values; the snapshot is still deferred.
   4. Snapshot done in Phase 11; see [ADR 019](architecture/019-snapshot-before-upgrade.md).

## Phase 2 — Library: universes, works, editions ✅

Goal: many books and shows; names per translation.

1. ✅ Works list: add/rename book or TV show (4.5.2, 4.8).
2. ✅ "Reading now" work; app opens into it (16.3).
3. ✅ Universes appear once a second work is added (4.6.1).
4. ✅ Editions per work; pick the active edition (4.9.4–4.9.5).
5. ✅ Names with work/edition scope; display name by active edition (4.9).
6. ✅ Appearance: link a character to the works it appears in (4.5.4).
   1. Per-work notes on an appearance: not yet; one notes field per character.
   2. Planned in Phase 13.
   3. Done in Phase 13; see [ADR 021](architecture/021-notes-per-book.md).

## Phase 3 — Reading flow

Goal: adding while reading takes under 10 seconds (16.11).
Split in two steps: 3a the card, 3b the list.

### Phase 3a — The card ✅

1. ✅ Structured fields: gender, age, occupation, location, status (5.4).
   1. Plus race / species, free text with suggestions from the series.
   2. Status "dead" shows † in the list.
2. ✅ Quick note with optional page/chapter that remembers the last value (16.6).
   1. Last value is per work and per device.
3. ✅ "First seen" marker (5.6).
   1. Set on add from the work being read and its last page/chapter.
4. ✅ Tags on the card, with suggestions from the series (4.12).
5. ✅ DB v4 and backup `schemaVersion` 3; older backups still import.

### Phase 3b — The list ✅

1. ✅ Filter by tag, work, status: one of each, combined (4.12, 8.3).
   1. Replaces the "Only characters of <work>" checkbox.
   2. Kept while the app runs; reset on relaunch.
2. ✅ Sorting: name, recently added, recently viewed, first seen (19.5.4).
   1. Remembered per device.
3. ✅ Recently viewed: "Recent" strip of the last 5 on Home (8.4).
4. ✅ Bulk add: paste names, one per line; existing names skipped (19.5.3).
5. ✅ Search: transliteration-tolerant fuzzy match on names (8.2).
   1. Russian ↔ Latin only; notes and tags are not searched.
6. ✅ Main actions within thumb reach (16.9).
   1. Find/add field in a fixed bottom bar on Home.
   2. Fixed "Add note" button on the card.
   3. iOS keyboard handling still needs a check on a real device.

## Phase 4 — Relations ✅

Goal: who is whose mother, friend, enemy.

1. ✅ Relation type catalog with inverses; symmetric types (6.3).
   1. Family, friends, foes, other; 31 built-in types.
2. ✅ Gender-neutral kinship shown gendered (6.4).
   1. The word follows the other character's gender.
3. ✅ Custom types (6.5).
   1. Word and optional reverse word on the relation; suggested from the series.
   2. No screen to rename a custom type everywhere.
   3. Types used in the series are one-tap chips, both ways.
4. ✅ Optional "from work / until work" scope and note (6.6).
   1. Scope is only a label; all relations always show.
5. ✅ Quick add from the card: type → pick character (6.7).
   1. "Relate" in the card's bottom bar; the picker can add a new character.
6. ✅ Relations as tappable chips on the card (9.2).
7. ✅ DB v5 and backup `schemaVersion` 4; older backups still import.

## Phase 4b — Card fields per series ✅

Goal: a short card by default; each book turns on the fields it needs.

1. ✅ Always shown: name, notes, quick notes, relations.
2. ✅ Optional: aliases and "Who is it" on by default; 9 more off.
   1. Status, gender, race, age, occupation, location.
   2. Tags, first seen, appearance.
3. ✅ "Card fields" checkboxes on the book's screen; set per series.
4. ✅ "More fields…" link on the card.
5. ✅ Hidden fields keep their data but show nowhere.
   1. No † or summary line in the list; no tag or status filter.
   2. A filter on a hidden field is dropped; "First seen" sort falls back to name.
6. ✅ DB v6 and backup `schemaVersion` 5; older data gets the default set.
7. ⏸ Postponed: field sets per entry kind.

## Phase 5 — Terms: places, groups, items ✅

Goal: track places, houses and items next to people.

1. ✅ Entry kinds: character, place, group, item, term (20.2).
   1. The card's faded kind word opens a chooser.
   2. Other kinds hide the character-only fields.
   3. No DB or backup version: `kind` existed; unknown kinds read as term.
2. ✅ Kind tabs in the list; kind icon in search (20.4).
   1. A faded word ("place") instead of an icon.
   2. New entries and "Add many" take the open tab's kind.
3. ✅ Link types: member of, lives in, owns, located in (20.3).
   1. A "Links" relation group; words read from the card's side.
   2. The picker guesses the kind of a new entry from the link.
4. ✅ Group card lists members (20.4.4).
   1. "Members (N)" section with "Add member".
5. ✅ Library: tapping a work reads it now; a pencil edits it.
6. ⏸ Postponed: own card-field sets per kind.
7. ✖ Won't do: limits on which kinds a link may join.

## Phase 6 — Cleanup tools ✅

1. ✅ Trash: deleted entries restorable for 30 days (19.5.2).
   1. Books too; a book brings back the entries deleted with it.
   2. Settings → "Open Trash"; Restore per row.
   3. After 30 days a row leaves Trash; nothing is erased.
   4. Book delete toast got Undo.
2. ✅ Merge duplicates: names, notes, relations; old name becomes alias (19.5.1).
   1. "Merge into…" on the card; the picked entry survives.
   2. Conflicting fields are picked one by one; notes can keep both.
   3. Undo in the toast; merged entries stay out of Trash.
3. ✅ "Who is it" example per kind.
4. ⏸ Postponed: "Delete forever" and "Empty trash".
5. ✖ Won't do: restoring a single relation from Trash.

## Phase 6b — Reading status ✅

Goal: know what is being read; open on the right book.

1. ✅ Work status: Reading, Paused, Finished, New.
   1. Set by hand on the book's screen only.
   2. Never changes on its own; "reading now" keeps it.
   3. The add form's "I am reading it now" gives Reading, else New.
2. ✅ Launch picker: "What are you reading now?"
   1. Fresh launch into Home with two or more Reading works.
   2. Last read first; "Open the library" for anything else.
   3. No question on resume or on a deep link.
3. ✅ DB v7 and backup `schemaVersion` 6; older data and files still import.
   1. The work read now becomes Reading; the rest New.
4. ✅ Status labels and filters in the Library; Phase 11.
   1. Chips filter; the Library still groups by series.

## Phase 7 — Look and feel

Split in two steps: 7a the look, 7b focus and polish.

### Phase 7a — The look ✅

1. ✅ Final palette: "Paper & Ink" with oxblood kept (15.4).
   1. Light gilt darkened to 3:1 for focus rings.
   2. Night accent lifted to 4.5:1 on deep paper.
   3. Field borders got their own 3:1 colour.
2. ✅ Serif everywhere: self-hosted Literata (15.3.2, 18.5).
   1. Variable weight 400–700, upright and italic.
   2. Latin and Cyrillic; 4 `woff2` files, 119 KiB, precached.
3. ✅ Manual light/night switch: System, Light, Night (15.3.6).
   1. Per device in `localStorage`; no flash on launch.
   2. The browser bar colour follows the theme.
4. ✅ Trash: a book row no longer repeats its series name.

### Phase 7b — Focus and polish ✅

1. ✅ iOS splash screens (18.2.2).
   1. Paper with the cameo; 11 portrait iPhone sizes.
   2. Not precached; iOS reads them on install.
2. ✅ Reading mode: current book, search/add, recent only (17.2.5).
   1. A book button on the "Reading now" row; per device.
3. ✅ "Keep screen awake" toggle (17.4).
   1. In Settings; hidden where the browser lacks Wake Lock.
   2. Applies only in reading mode.
   3. A hint for installed apps before iOS 18.4 (WebKit bug).
4. ✅ Accessibility pass + audit in CI (18.8, 18.10).
   1. axe runs in e2e on every main screen, light and night.
   2. No rule disabled; one contrast fix, larger small targets.
   3. One gilt focus ring for links and buttons.
5. ✅ Long "Who is it" hints clip at 390 px in Literata.
   1. Three hints shortened; an e2e test measures every hint.
6. ✖ Won't do: landscape and iPad splash screens.
7. ✖ Won't do: night splash; iOS picks it by `media` only.

## Phase 8 — Photos and book lookup

1. Image module: resize on device to WebP, store as Blob (5.5).
2. Character photos from gallery or camera (5.5).
3. Book lookup: Open Library, fallback Google Books (21.3).
4. Cover download and shrink; verify CORS first (21.5).
5. Export with or without images (`.zip`) (5.5.3, 10.2).

## Phase 9 — Visualization

1. ✅ Local graph on the character card (12.2.1); phase 9a, see [ADR 017](architecture/017-local-graph-and-family-tree.md).
   1. "Graph" link by the card's Relations heading; own screen.
   2. One step: the entry, its neighbours, lines among them.
   3. Lines coloured by group; foes dashed, links dotted; a legend.
   4. Tapping a node opens its card.
   5. Cytoscape.js in a lazy chunk, precached for offline.
   6. A 2-step toggle was tried and dropped: too crowded at 390 px.
2. ✅ Family tree (12.2.2); phase 9a.
   1. Characters only; two generations up and two down.
   2. Offered only when the character has family.
3. ✅ Full series graph with zoom, pan, filters (12.2.3); phase 9b, see [ADR 018](architecture/018-series-graph.md).
   1. "Graph" link in Home's list controls; own screen.
   2. Switch: the book read now, or the whole series.
   3. Every entry shows, with or without relations.
   4. Filter chips: line groups and kinds; kept until relaunch.
   5. A tap lights up a node and its ties; a bar opens its card or graph.
   6. Built-in `cose` layout; no saved positions; 200 entries in about 0.4 s.
   7. Fit button and a CSS full screen; Back leaves it.
4. ✖ Won't do: a text alternative for screen readers; the author chose none.
5. ✅ `fcose` layout: tried in Phase 15; `cose` stays.
6. ✖ Won't do: a filter by book beyond the read-now switch; it looks strange.

## Phase 10 — Russian UI

1. ✅ i18n layer for all strings (9.5.1); phase 10a, see [ADR 016](architecture/016-ui-language-i18n.md).
   1. Hand-rolled `t()` in `src/i18n/`; English in `en.ts`, keys typed.
   2. Plurals by `Intl.PluralRules`; numbers and dates by the UI language.
   3. Domain keeps ids and codes; words moved to the dictionary.
   4. No visible change; e2e pin `locale: 'en-US'`.
2. ✅ Russian translation; language switch in Settings (9.5.2); phase 10b.
   1. `src/i18n/ru.ts`; the type rejects a missing or extra key.
   2. Default follows the browser; System / English / Русский per device.
   3. `<html lang>` set before the first paint.
   4. Relation words are short phrases; names are never declined.
3. ✖ Won't do: Russian app name and manifest; "Personae" in every language.

## Phase 11 — Polish ✅

1. ✅ Sort words no longer clip on Home at 390 px.
   1. "Add many" and "Graph" moved to a row of their own.
   2. Words kept; an e2e test checks every option, English and Russian.
2. ✅ Copy before a DB upgrade (13.5); see [ADR 019](architecture/019-snapshot-before-upgrade.md).
   1. Own database `personae-snapshots`; only the latest copy.
   2. Settings: "Save as file" and "Restore".
   3. The error screen offers the copy if the DB fails to open.
3. ✅ Copy before "Replace all" import; same store and section.
   1. Restore takes no new copy; merge takes none either.
4. ✅ Library: status on each row; chips filter by status.
   1. Kept until relaunch; series groups stay.
5. ✖ Won't do: grouping the Library by status; the chips cover it.
6. ✖ Won't do: a "Delete copy" button; the copy stays until replaced.

## Phase 12 — Cleanup ✅

1. ✅ Roadmap: dropped items marked ✖, postponed items ⏸.
2. ✅ Settings hides the copy 30 days after it was made; see [ADR 019](architecture/019-snapshot-before-upgrade.md).
   1. The copy stays stored.
   2. The error screen still offers it, at any age.

## Phase 13 — Per-book notes ✅

Done after Phases 14 and 15; see [ADR 021](architecture/021-notes-per-book.md).

1. ✅ A note per book on an appearance (4.5.4).
   1. A small field under each checked book in "Appears in".
   2. Book order kept; the book read now is marked.
   3. Unchecking a book hides its note but keeps it.
   4. Series with one book: no per-book notes.
   5. Back to one book: the notes hide and are kept.
2. ✅ Merge of duplicates joins two notes of one book.
3. ✅ DB v8 and backup `schemaVersion` 7; older files still import.
   1. The first real use of the copy before an update.
   2. An e2e test upgrades a v7 database and restores the copy.

## Phase 14 — Android share target ✅

Done before Phase 13; see [ADR 020](architecture/020-service-worker-share-target.md).

1. ✅ Receive a backup file shared to Personae (18.12.2).
   1. `.json` and `.txt` only.
   2. Settings opens with Merge / Replace all / Cancel.
2. ✅ Custom service worker (`injectManifest`).
   1. Keeps precache, offline and the update banner.
3. ✅ iOS has no share target; the import hint says "Save the file to Files first".
4. ✅ e2e: a form POST to the action URL; offline launch.
5. ⏳ Check on a real Android phone with Telegram.

## Phase 15 — Try `fcose` ✅

1. ✅ Compare `fcose` to `cose` on 200 entries: look, time, bundle size.
2. ✅ Keep the better one; record the numbers in ADR 018.
   1. `cose` stays: no clear gain in look.
   2. `fcose` is 0.15 s faster at 4× slowdown but adds 33 kB gzipped.
   3. No code change and no version bump.

## Phase 16 — Release year and story order ✅

See [ADR 022](architecture/022-release-year-and-story-order.md).

1. ✅ Release year per book or TV show; not per edition.
   1. Set on the book's screen; 1 to 2100; empty means none.
   2. The Library row shows it: "Book · 1996 · Reading".
2. ✅ Story order per book; for a series of two or more.
   1. 0 for a prequel; halves like 1.5 allowed.
3. ✅ Series switch in the Library: "By year" / "By story".
   1. Default "By year"; no year anywhere keeps the order added.
   2. One comparator in `src/domain/library.ts`; every list of works uses it.
4. ✅ DB v9 and backup `schemaVersion` 8; older files still import.
   1. An e2e test upgrades a v8 database and restores the copy.
5. ✅ Fix: the "Shares characters with" list had status chips pasted inside.
   1. It now lists every series, whatever the status chip.
6. ⏸ Year in the launch picker; not asked for.

## Phase 17 — Fullscreen in reading mode ✅

See [ADR 015](architecture/015-reading-mode-wake-lock-a11y.md), [UC-51](use-cases/look/uc-51-fullscreen-reading.md).

1. ✅ Reading mode on asks for fullscreen; off leaves it.
   1. Hides the phone's status and navigation bars.
   2. The app's own header stays.
2. ✅ A fullscreen button after a relaunch or a system exit.
   1. Only while reading and not in fullscreen.
3. ✅ No change where the Fullscreen API is missing (iPhone).
4. ⏳ Check on a real Android phone: browser tab and installed app.
5. ✅ Fix: a quick note longer than two lines was cut.
   1. Firefox and Safari before 26.2 lack `field-sizing: content`.
   2. `src/ui/autosize.ts` grows the box there; notes per book too.
6. ✅ Reading mode keeps the reader on the book.
   1. The title shows, but it no longer opens the Library.
   2. The header hides the Settings button.
   3. A fresh launch skips the launch picker.
7. ✅ Reading mode keeps the character list.
   1. Only tabs, sort, filter and "Add many" hide.
8. ✅ Reading mode lasts one session; a fresh start turns it off.
   1. See [ADR 023](architecture/023-reading-mode-per-session.md).

## Phase 18 — Book notes ✅

See [ADR 024](architecture/024-book-notes.md), [UC-52](use-cases/library/uc-52-book-notes.md).

1. ✅ Quick notes on a book, as on a character.
   1. Text plus page/chapter; edit in place; cleared text removes.
   2. The last place is shared with character notes.
2. ✅ A Notes tab on Home, right after People.
   1. Notes of the book read now, newest first.
   2. "Add note" replaces the find field there.
   3. The tab bar always shows now.
3. ✅ Reading mode shows the People and Notes tabs.
4. ✅ One composer and one note list for the card and the tab.
5. ✅ DB v10 and backup `schemaVersion` 9; older files still import.
   1. An e2e test upgrades a v9 database and restores the copy.
6. ✖ Not in scope: search in notes, links to characters, Markdown.

## Phase 19 — Editions belong to the series ✅

See [ADR 025](architecture/025-series-editions.md), [UC-12](use-cases/library/uc-12-manage-editions.md), [UC-13](use-cases/characters/uc-13-name-per-edition.md), [UC-53](use-cases/library/uc-53-next-book-same-edition.md).

1. ✅ Editions live on the series; each book ticks the ones it has.
   1. The active edition stays per book.
   2. The book card lists series editions: checkbox, label, radio.
   3. Unticking leaves this book only; an unused edition is hidden.
2. ✅ One name per series edition on the character card.
   1. A name typed once shows in every book with that edition.
3. ✅ A new book in a series starts with the last used edition.
4. ✅ Merge import joins the edition lists of a series.
5. ✅ DB v11 and backup `schemaVersion` 10; older files still import.
   1. Same labels in a series merge; the newest book's name wins.
   2. The other names become aliases.
6. ⏳ Deferred: merging two series editions by hand.
7. ⏳ Deferred: an e2e test that upgrades a v10 database.
   1. The upgrade has unit tests on a real Dexie v10 database.

## Phase 20 — A rename stays in its edition ✅

See [ADR 026](architecture/026-name-follows-active-edition.md), [UC-54](use-cases/characters/uc-54-rename-in-active-edition.md), [UC-13](use-cases/characters/uc-13-name-per-edition.md).

1. ✅ Fix: a rename in book 2 changed the name in book 1.
2. ✅ The card's top field edits the active edition's name.
   1. Label "Name · <edition>"; no edition means the global name.
   2. The global name follows when it equals the old edition name.
3. ✅ A new entry also gets the active edition's name.
   1. Quick add, bulk add and the relation picker.
4. ✅ Other editions fold under "Other editions".
5. ✅ No backfill; no DB or backup schema change.
6. ⏳ Deferred: a way to edit the global name while an edition is active.

## Parked

1. LAN sync server (11.6).
2. Cloud sync: Google Drive, Dropbox (11.4.2).
3. TV show lookup via TVmaze (21.3.3).
4. Barcode scanning (21.7).
