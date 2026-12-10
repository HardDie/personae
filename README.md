# Personae

Keep track of characters in the books you read.

Open https://harddie.github.io/personae/ on your phone and install it:
- **Android (Chrome):** tap **Install** in the banner, or menu → **Install app**.
- **iPhone (Safari):** **Share** → **Add to Home Screen**.

Your data stays on your device. Nothing is sent anywhere.

## Development

Uses [mise](https://mise.jdx.dev) for Node and tasks:

```sh
mise install     # Node version from mise.toml
mise run dev     # http://localhost:5173/personae/
mise run ci      # type check, unit tests, e2e tests
mise tasks       # list all tasks
```

Plain `npm run …` scripts work too.
