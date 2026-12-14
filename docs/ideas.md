# Ideas

Raw idea collection for the "book characters" app.
Later converted into a roadmap.

Legend:
- **[you]** idea from the author.
- **[sugg]** suggestion from Claude, not yet accepted.
- **[ok]** accepted.
- **[no]** rejected or out of scope.
- **[?]** open question, see the last section.

---

## 1. Vision and scope

1. [you] Track characters of books and TV shows in one place.
2. [you] Goal: quickly recall who a character is while reading or watching.
3. [you] Start with one book, grow to many books and shows without migration pain.
4. [you] The same character can appear in many books or shows.
5. [sugg] Main use case: "I met a name on page 200, who is this?" in under 5 seconds.
6. [ok] Single user. Sharing is only between the user's own devices.

## 2. Platform and deployment

1. [you] PWA, installable on a phone.
2. [you] Hosted on GitHub Pages (static site, no backend).
3. [sugg] Fully offline after first load (service worker caches the app shell).
4. [sugg] Mobile-first layout; works on desktop too.
5. [sugg] Auto-deploy to GitHub Pages from `main` via GitHub Actions.
6. [ok] Easy updates when a new version is published on GitHub (see section 13).
7. [ok] The app is meant to be installed on every phone (Android and iOS).
   1. [ok] In a plain browser tab, show an install guide and a warning banner.
   2. [ok] Only warn; never block usage.
8. [sugg] Tech stack (author left the choice to Claude):
   1. TypeScript + Vite.
   2. Svelte for UI: small bundle, little boilerplate.
   3. Dexie.js over IndexedDB.
   4. `vite-plugin-pwa` (Workbox) for service worker and manifest.
   5. Vitest for unit tests, Playwright for a few end-to-end checks.

## 3. Storage and data safety

1. [you] Data lives on the device, no server.
2. [you] Data must survive a browser cache flush.
3. [you] Export to a file and import from a file.
4. [ok] Store data in IndexedDB, not localStorage (bigger, structured).
5. [ok] Call `navigator.storage.persist()` so the browser does not evict data.
6. [sugg] Show persistence status in Settings ("protected" / "may be evicted").
7. [sugg] Note: "Clear site data" in browser settings still wipes IndexedDB.
   1. No web app can fully prevent this.
   2. Export or sync is the real safety net.
8. [ok] iOS Safari evicts data of non-installed sites after ~7 days unused.
   1. Installing the app (2.7) solves this.
9. [sugg] Backup reminder: "Last backup was 14 days ago, back up now?".
10. [sugg] Optional auto-save of backup via File System Access API where supported (Chrome desktop).
11. [sugg] Schema version in the data and in the export file, with migrations.

## 4. Data model

1. [you] A character has a name, aliases, appearance description, other info.
2. [you] Characters have relations: brother, mother, friend, enemy, etc.
3. [you] One character can be in many books or shows.
4. [you] A character can have a different name per book (different translators).
5. [ok] Entities:
   1. **Universe** (series/franchise): groups works sharing characters.
   2. **Work**: a book or a TV show (whole show, not per season/episode).
   3. **Character**: belongs to exactly one universe.
   4. **Appearance**: link character ↔ work, with notes.
   5. **Relation**: link character ↔ character with a type (see section 6).
6. [ok] A single book = a universe with one work, created implicitly.
   1. User does not see "universe" until they add a second work.
   2. This makes "one book → many books" a no-op migration.
7. [ok] Universe is a hard boundary.
   1. Characters and relations never cross universes.
8. [ok] Books and TV shows can live in the same universe.
9. [ok] Names with scope (answers "two sets of names"):
   1. A character has a list of names.
   2. Each name has a kind: main, alias, nickname, title.
   3. Each name has an optional scope: a work and an edition.
   4. **Edition** = one translation of a work, e.g. "RU, translator X".
   5. A work has 0..n editions; the user picks the active one.
   6. Display name = main name of the active edition, else the global main name.
   7. Search always matches all names of all editions.
   8. Later: editions belong to the series; a name is set once per edition.
      1. Each book ticks its editions; the active one stays per book.
      2. See ADR 025.
10. [sugg] Stable IDs (UUID) for all entities; needed for import, merge and sync.
11. [sugg] Every record has `updatedAt` and soft delete (tombstone); needed for sync.
12. [sugg] Free-form tags: "House Stark", "main", "dead", "villain".
13. [sugg] Groups/factions as entities (family, guild, army): later.

## 5. Characters

1. [you] Name, aliases.
2. [you] Appearance: how the character looks.
3. [you] General info, enough to understand who the character is.
4. [sugg] Structured fields + free text:
   1. Gender, age, occupation/title, location, status (alive/dead/unknown).
   2. Short one-line summary shown in lists.
   3. Long notes in Markdown.
   4. [you] Race / species: free text (human, elf, dragon, android), suggested from the series.
5. [ok] Optional photos/avatar (from gallery or camera).
   1. [sugg] Resize and compress on device (e.g. 512 px WebP).
   2. [sugg] Store as Blob in IndexedDB.
   3. [sugg] Export with or without images.
6. [sugg] "First seen" marker: work + chapter/page (or episode).
7. [sugg] Quotes: memorable lines or the passage where the character is introduced.

## 6. Relations

1. [you] Types: brother, mother, friend, enemy, and similar.
2. [ok] Relation record: from, to, type, optional note, optional time scope.
3. [ok] Relation types are a catalog; each type has a label and an inverse.
   1. Directed: parent ↔ child, mentor ↔ student, master ↔ servant.
   2. Symmetric: sibling, spouse, friend, enemy, rival, ally, lover, colleague.
   3. Storing one record shows it on both cards via the inverse label.
4. [ok] Kinship types are gender-neutral in data, gendered on screen.
   1. "parent" shows as "mother" if the character is female.
   2. Keeps the catalog small: no separate brother/sister/mother/father.
5. [ok] Built-in catalog + user-defined custom types (with inverse).
6. [ok] Optional time scope at work level, not chapter level.
   1. "from work" / "until work", both empty by default.
   2. Covers "friend in book 1, enemy in book 3" without complexity.
   3. Free note covers the rest: "secretly", "former", "claims to be".
7. [ok] Quick add from the card: pick type, search the other character, done.

## 7. Spoilers and reading progress

1. [no] Spoiler mode.
   1. Reason: the user fills the data, so it never runs ahead of their reading.
2. [sugg] Keep only "first seen" (5.6) as a light progress hint.

## 8. Search and navigation

1. [sugg] Global search across all names, aliases, notes.
2. [sugg] Fuzzy search: tolerant to typos and transliteration variants.
3. [sugg] Filter by work, tag, status.
4. [sugg] Recently viewed characters.
5. [sugg] Quick-add: type a name, save, fill details later.

## 9. UX and UI

1. [sugg] Bottom navigation: Characters, Works, Search, Settings.
2. [sugg] Character card: summary on top, aliases, relations as tappable chips.
3. [sugg] Dark mode (reading at night).
4. [sugg] Large touch targets, one-hand usage.
5. [ok] UI language: English first.
   1. All strings go through an i18n layer from day one.
   2. Russian added later; user picks the language in Settings.

## 10. Import, export and sharing

1. [you] Export all data to a file, import from a file.
2. [sugg] Format: JSON with schema version (zip when images are included).
3. [sugg] Export scope: everything, or one universe.
4. [sugg] Import modes: replace all, or merge by ID (newest `updatedAt` wins).
5. [no] Sharing with other people.
6. [sugg] "Send to my other device" via the phone share sheet (Web Share API).

## 11. Sync between devices

1. [you] Sync between the user's devices would be perfect.
2. [sugg] GitHub Pages has no backend, but the browser can talk to cloud APIs directly.
3. [sugg] Options:
   1. **File export/import + share sheet**: zero setup, manual. Baseline.
   2. **Google Drive (appDataFolder)**: hidden app folder in the user's Drive.
      1. OAuth runs in the browser; no server needed.
      2. Needs a Google Cloud OAuth client ID, registered once by the author.
      3. Best fit for most users.
   3. **Dropbox**: same idea, PKCE OAuth in browser.
   4. **GitHub Gist + personal token**: easy to build, awkward for non-developers.
   5. **Direct device-to-device (WebRTC)**: needs a signaling server. Rejected.
4. [ok] Plan: file export/import + share sheet only.
   1. Phone A shares the file; phone B imports it in merge mode.
   2. [no] Google Drive, Dropbox, Gist, WebRTC.
   3. Data model stays merge-ready (4.10, 4.11), so cloud sync can be added later.
5. [ok] Merge rule: per record, newest `updatedAt` wins; tombstones propagate deletes.
   1. Fine for one person editing on two devices.
   2. CRDTs would be overkill.
6. [you] Idea: self-hosted sync server in the LAN (Docker container).
   1. [sugg] Possible, as an optional later feature. Constraints:
      1. The app runs on `https://…github.io`; browsers block calls to plain `http://192.168.x.x` (mixed content).
      2. So the server needs HTTPS with a certificate the phones trust.
      3. Chrome also requires a Private Network Access header (`Access-Control-Allow-Private-Network`).
   2. [sugg] HTTPS options:
      1. Tailscale: `tailscale serve` gives a trusted `*.ts.net` cert; also works outside home.
      2. Own domain: DNS name → LAN IP, Let's Encrypt cert via DNS challenge.
      3. Self-signed cert installed on every phone: works, but painful (especially iOS).
   3. [sugg] Server stays tiny:
      1. Go binary + SQLite (or one JSON file), in Docker.
      2. Two endpoints: `GET /changes?since=…`, `POST /changes`.
      3. Same merge rule as file import (11.5); reuse one merge module.
      4. Shared secret token in Settings; no user accounts.
   4. [no] Parked for now; file sharing is the only sync. May return later.

## 12. Visualization

1. [you] Relation graph like Obsidian's graph view: nice-to-have.
2. [ok] Three views, from most to least useful on a phone:
   1. **Local graph** on the character card: the character and 1–2 hops of neighbors.
   2. **Family tree** for kinship types: readable layered layout.
   3. **Full universe graph** (Obsidian style): force layout, zoom, filter by type.
3. [sugg] Library: Cytoscape.js (layouts for both force and tree).
4. [sugg] Color edges by relation group: family, friendly, hostile, other.

## 13. App updates

1. [you] App must be easy to update when a new version appears on GitHub.
2. [sugg] Flow:
   1. On launch and on resume, the service worker checks for a new version.
   2. If found, show a banner: "Update available — Reload".
   3. No silent reload, so the user never loses an unsaved form.
3. [sugg] Settings shows the current version and a "Check for updates" button.
4. [sugg] Short "What's new" note after an update.
5. [sugg] Data migrations run automatically on first launch of a new version.
   1. Auto-backup (export to IndexedDB snapshot) before a migration.
   2. [ok] Done in Phase 11: one copy in its own IndexedDB (ADR 019).
6. [sugg] Version = git tag; stamped into the build by CI.

## 14. Development principles

1. [you] KISS: keep it stupid simple.
2. [you] One module does one thing, does it well, and is covered with tests.
3. [sugg] Practical rules:
   1. Domain logic is plain TypeScript, no UI or storage imports.
      1. Examples: name resolution, relation inverses, merge, migrations, search.
   2. Storage sits behind a small repository interface; UI never touches IndexedDB.
   3. UI components stay thin: render state, call domain functions.
   4. Few dependencies; each one must earn its place.
   5. Unit tests for every domain module; a few end-to-end tests for main flows.
   6. CI runs lint + tests on every push; deploy only if green.
   7. Small modules over clever abstractions; no premature generalization.

## 15. Visual identity

1. [you] The app should feel like a book.
2. [you] Create the palette at the start of development.
3. [sugg] Book feel, kept simple:
   1. Warm paper background (cream), ink-dark text, no pure white or pure black.
   2. Serif font for names and headings (e.g. Literata or Lora, self-hosted).
      1. [ok] Serif everywhere vs serif headings + sans UI: decide during development.
      2. [ok] Decided: serif everywhere, self-hosted Literata (ADR 014).
   3. Character card looks like a "Dramatis Personae" page entry.
   4. Thin ornamental dividers; small-caps section titles.
   5. Bookmark ribbon as the accent element (current book, active tab).
   6. Night theme: dark sepia, low contrast, easy on eyes in bed.
   7. No heavy textures or skeuomorphic page curls; light touches only.
4. [sugg] Palette direction (finalized at dev start):
   1. Paper, Ink, Faded ink (secondary text).
   2. Accent: bookmark red (oxblood) or library green.
   3. Relation colors: family, friendly, hostile, other (muted, ink-like).
5. [ok] Icon: **Cameo** (5.1). Other ideas kept for reference:
   1. **Cameo**: a profile silhouette in an oval frame, on a book cover. Reads well at small size.
   2. **Bookmark with a face**: a ribbon bookmark whose tip forms a head-and-shoulders silhouette.
   3. **Open book + three heads**: silhouettes rising from the pages, like a pop-up book.
   4. Recommendation: Cameo, simple shapes, works as a maskable icon.
6. [ok] Name: **Personae** (6.1). Other ideas kept for reference:
   1. **Personae** — from "Dramatis Personae", the list of characters in a play or novel. Recommended.
   2. **Dramatis** — same root, sounds more like an app.
   3. **Cameo** — matches the icon; "a small character appearance".
   4. **Marginalia** — notes in book margins.
   5. **Who's Who** — plain and clear, but generic.

## 16. UX: adding while reading

1. [you] Main scenario: reading a book and adding characters or facts at the same moment.
2. [you] Must be easy, fast, and convenient.
3. [sugg] "Reading now" context:
   1. The app opens straight into the current book.
   2. New characters and notes default to the current book and universe.
4. [sugg] One field does search and add:
   1. Big input at the top: type a name.
   2. Matches appear instantly (all names, aliases, editions).
   3. No match → "Add 'Name' as new character" in one tap.
5. [sugg] Only the name is required; everything else is optional, filled later.
6. [sugg] Quick note on a known character:
   1. Tap the character → "Add note" → type → done.
   2. Optional page/chapter field remembers the last value.
7. [sugg] Autosave; no Save buttons.
8. [sugg] Undo toast instead of "Are you sure?" dialogs.
9. [sugg] Reachable with one thumb: main actions at the bottom.
10. [sugg] Keyboard dictation works in every text field (OS feature, no extra code).
11. [sugg] Target: add a new character in under 10 seconds.

## 17. Focus: no distractions

1. [you] The app should help you stay with the book, without distractions.
2. [sugg] What the app does:
   1. Runs installed in standalone mode: no browser bar, no tabs.
   2. No notifications, badges, feeds, streaks, or ads.
   3. No network needed while reading.
   4. Calm UI: muted colors, no animations beyond the minimum.
   5. "Reading mode": only the current book, search/add field, and recent characters.
3. [sugg] Limit: a web app cannot block other apps or notifications.
   1. Settings can link to OS Focus / Do Not Disturb / Digital Wellbeing.
4. [ok] Optional "Keep screen awake" toggle in Settings (Wake Lock API), off by default.

## 18. PWA essentials (checklist)

1. [sugg] Web app manifest:
   1. `name` "Personae", `short_name`, `description`.
   2. `display: standalone`, `theme_color`, `background_color` (paper color).
   3. `start_url` and `scope` set to the GitHub Pages subpath (`/<repo>/`).
   4. Icons 192 and 512 px, plus a maskable icon (Cameo inside the safe zone).
2. [sugg] iOS extras (iOS ignores parts of the manifest):
   1. `apple-touch-icon` 180 px.
   2. `apple-touch-startup-image` splash screens, else a white flash on launch.
   3. Install guide: iOS has no install prompt; show "Share → Add to Home Screen".
3. [sugg] Android: use `beforeinstallprompt` for an "Install" button.
4. [sugg] Hash routing (`#/character/…`): GitHub Pages has no SPA fallback.
5. [sugg] Self-host fonts and all assets; nothing loaded from CDNs.
6. [sugg] Safe areas for notches: `viewport-fit=cover` + `env(safe-area-inset-*)`.
7. [sugg] Respect system font size, dark mode preference, reduced motion.
8. [sugg] Accessibility: labels, contrast, screen reader friendly.
9. [sugg] Handle storage errors (quota full, private mode) with a clear message.
10. [sugg] Lighthouse PWA/accessibility audit in CI.
11. [no] Privacy statement: nothing is tracked and there is no backend, so not needed.
12. [sugg] File sharing between phones, platform notes:
    1. Sending: Web Share API with files works on iOS and Android.
    2. Receiving on Android: app can be a share target (manifest `share_target`).
    3. Receiving on iOS: not supported; save to Files, then "Import" in the app.
    4. [ok] Messengers work: the share sheet lists Telegram, WhatsApp, email, AirDrop, Nearby Share.
       1. Typical flow: send the file to yourself (Telegram "Saved Messages").
       2. Android: tap the file in the messenger → share to Personae → import.
       3. iOS: tap the file → "Save to Files" → Personae → Import.
    5. [sugg] File name: `personae-backup-YYYY-MM-DD.json` (or `.zip` with images).
       1. Standard extensions; custom ones confuse iOS and some messengers.
       2. Shared files use `.txt`: Chrome on Android refuses to share `.json`.

## 19. Existing apps: inspire or discard

1. Researched apps:
   1. Kindle X-Ray: auto-built People/Terms lists for Kindle books.
   2. Bookly: reading tracker with a character section; free tier limits characters.
   3. Bookopedia: notes with characters and relationships.
   4. BookLink: characters and relations, series, tags, ISBN scanning.
   5. InDelve: characters, plot points, places on a timeline.
   6. Chapterly, Readcap: reading journals with character notes.
   7. Story Roster, Book Companion: ready-made character guides.
   8. Writer tools (Campfire, World Anvil): rich character/world bibles.
2. Gaps we fill:
   1. Most are native-only (often iPhone only); we are a free cross-platform PWA.
   2. Most are reading journals with characters bolted on; we focus on characters.
   3. None handle translations (names per edition).
   4. Few handle book + TV show in one universe.
   5. Data is ours: offline, no account, export file.
3. Inspire:
   1. [ok] X-Ray "Terms": places, houses, items, made-up words. See section 20.
   2. [sugg] Bookly "how a character changes": dated notes with page/chapter (16.6 covers it).
   3. [ok] BookLink ISBN / title lookup to fill book title, author, cover. See section 21.
   4. [sugg] X-Ray complaint "it shows spoilers": confirms user-entered data (section 7).
   5. [sugg] Paywall on character count is a common complaint: we stay free, unlimited.
4. Discard:
   1. [no] Auto-generated character lists from book text: needs the ebook and AI/server.
   2. [no] Ready-made guides from the internet: copyright, needs a server.
   3. [no] Reading journal features: ratings, TBR lists, reading stats, goals.
   4. [no] Social features: reviews, friends, feeds.
   5. [no] Timeline of plot events: heavy UI; notes with page numbers are enough.
5. New ideas from research:
   1. [ok] Merge duplicate characters.
      1. Common in books: a stranger is later revealed to be a known character.
      2. Merge combines names, notes, relations; the old name becomes an alias.
   2. [ok] Trash: deleted characters stay restorable for 30 days.
   3. [ok] Bulk add: paste a list of names (e.g. a cast list), one per line.
   4. [ok] Sort list by name, recently added, recently viewed, first seen.

## 20. Terms: places, groups, items

1. [ok] Track more than people, like Kindle X-Ray "Terms".
2. [ok] KISS model: one **Entry** entity with a `kind`, not a new entity per kind.
   1. Kinds: character, place, group (house, family, guild), item, term (other).
   2. Every entry reuses: names per edition, aliases, notes, tags, photos, merge, trash, search.
   3. Translators rename places too, so names per edition matter for terms as well.
   4. Character-only fields (gender, age, status) show only for kind = character.
   5. Replaces the separate "Groups/factions" idea (4.13).
3. [ok] Links between entries reuse relations (section 6), new types:
   1. member of ↔ has member (character → group).
   2. lives in ↔ home of (character → place).
   3. owns ↔ owned by (character → item).
   4. located in ↔ contains (place → place).
4. [ok] Display:
   1. List has tabs: People · Places · Groups · Items · Terms (empty tabs hidden).
   2. Default tab: People. Search covers all kinds; results show a small kind icon.
   3. Quick add: new entries are characters; kind can be changed on the card.
   4. Card layout is the same for all kinds; group card lists its members.

## 21. Book and TV show lookup

1. [ok] Find book info by ISBN or title.
2. [ok] Download the cover, shrink it, store it locally.
3. [sugg] Sources (free, no API key, callable from the browser):
   1. **Open Library**: search by title/author/ISBN; covers by ISBN or cover ID.
   2. **Google Books API**: better coverage of non-English (e.g. Russian) books; fallback.
   3. [no] TVmaze TV show lookup: not now; TV shows are entered manually.
   4. Not TMDB/IMDb: need an API key, which would be public in a static app.
4. [sugg] Flow:
   1. "Add book" → type title or ISBN → pick a result → title, author, year, cover filled in.
   2. Everything stays editable; manual entry always works offline.
5. [sugg] Covers:
   1. Downloaded once, resized on device (e.g. 300 px wide, WebP, ~20–30 KB).
   2. Same image module as character photos (5.5): one resize pipeline.
   3. Risk: the image host must allow CORS to read the image; verify in an early spike.
6. [sugg] Network is used only during lookup; the rest of the app stays offline.
7. [no] Barcode scan of the ISBN with the camera; typing ISBN or title is enough.
   1. Android Chrome: built-in `BarcodeDetector`, no library.
   2. iOS: needs a library (e.g. ZXing); adds size.

## 22. Open questions

None right now. Add more ideas, or say "enough" to build the roadmap.
