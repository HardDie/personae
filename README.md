<p align="center">
  <img src="assets/icon.svg" alt="Personae icon" width="128" height="128">
</p>

<h1 align="center">Personae</h1>

<p align="center">
  Keep track of characters in the books you read and the shows you watch.<br>
  <a href="https://harddie.github.io/personae/"><b>harddie.github.io/personae</b></a>
</p>

## Why

You are on page 200 and a name comes up. Who is this again?
The brother? The innkeeper from chapter three? A villain under another name?

Long novels, fantasy series and slow TV shows have dozens of characters.
You put a book down for a month, and half of them are gone from memory.
Searching the web for a reminder brings spoilers.

Personae is a small notebook for exactly this.
Write down who a character is as you meet them.
Find them again in a few seconds when the name comes back.

## What it does

- **One field to find or add.** Type a name: it finds the character, or adds a new one.
- **Forgiving search.** Typos and different spellings still match.
- **Character cards.** Who they are, aliases, notes, and quick notes with a page or chapter.
- **Relations.** Family, friends, enemies, and your own types; tap to jump between cards.
- **Places, groups, items, terms.** Not only people.
- **Series and editions.** A character can appear across many books or seasons.
- **Reading mode.** A calm screen that stays awake while you read.
- **Light and night themes.** English and Russian.

## Private and offline

- No account, no server, no tracking.
- All data stays on your device.
- Works without internet after the first visit.
- Back up to a file and share it to Telegram, AirDrop, or email.
- On Android, share a backup file to Personae to import it.
- Restore the file on any device to move your data.

## Install on your phone

Install the app, do not just bookmark it.
An installed app opens full screen, works offline, and keeps your data safe.
iPhone deletes data of sites that are not installed after about a week of disuse.

### Android (Chrome)

1. Open [harddie.github.io/personae](https://harddie.github.io/personae/) in Chrome.
2. Tap **Install** in the banner at the bottom.
3. No banner? Open the **⋮** menu and tap **Install app** or **Add to Home screen**.
4. Open Personae from your home screen.

### iPhone and iPad (Safari)

1. Open [harddie.github.io/personae](https://harddie.github.io/personae/) in Safari.
2. Tap the **Share** button (square with an arrow up).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**.
5. Open Personae from your home screen.

### Updates

The app updates itself.
When a new version is ready, it shows a **Reload** button.
Your data is not touched.

## Development

Uses [mise](https://mise.jdx.dev) for Node and tasks:

```sh
mise install     # Node version from mise.toml
mise run dev     # http://localhost:5173/personae/
mise run ci      # type check, unit tests, e2e tests
mise tasks       # list all tasks
```

Plain `npm run …` scripts work too.
Notes for contributors are in [CLAUDE.md](CLAUDE.md) and [docs/](docs/).
