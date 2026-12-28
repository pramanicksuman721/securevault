# Contributing to SecureVault

Thank you for your interest in SecureVault. Small, clear changes are welcome.

## Ground rules

- Keep the app offline and free of dependencies. It uses only plain HTML, CSS
  and JavaScript with the browser's Web Crypto API.
- Keep all vault data on the device. No analytics, no tracking, no network calls.
- Keep the app easy to use. Use plain words in the screen text.
- Do not commit real passwords, vaults, signing keys or `keystore.properties`.

## Run the app

You need Node.js 18 or newer. There is nothing to install.

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## Run the tests

```bash
npm test
```

All tests must pass before you send a change. If you change how the app checks
or saves data, add a test for it in `tests/`.

The browser tests need Playwright. Install it once, then run them:

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

They start the local server themselves on port 4173. If you change a main
screen flow (create vault, add/edit/delete, lock, backup, offline), update
`e2e/app.pw.mjs` too.

## Change the web app

1. Edit the files in the project root: `index.html`, `styles.css` and `js/`.
2. If you changed a cached file or the offline file list (`APP_SHELL` in
   `sw.js`), bump the number in `CACHE_NAME` there by one. See the cache
   version rule in the README. Without the bump, users keep the old files.
3. Run `npm test` and `npm run test:e2e`.
4. Copy the web files into the Android project:

   ```bash
   bash android/sync-web.sh
   ```

   The files in `android/app/src/main/assets/www/` must stay the same as the
   files in the root.

5. Check the screens you changed in a browser, on a desktop size and a phone
   size (390 px wide).

## Send a change

1. Open an issue first for big changes, so we can agree on the approach.
2. Make a branch and keep each pull request small and about one thing.
3. Say in the pull request what you changed, why, and what you checked.
4. Link the issue it closes, if there is one.

## Report a security problem

Do not open a public issue for a security problem. Follow
[SECURITY.md](SECURITY.md) instead.

## Code style

- Use plain modern JavaScript (ES modules), two-space indents and semicolons.
- Use `textContent` or the existing escape helpers for any value from the vault.
  Do not put vault data into HTML strings.
- Use simple, active words in user-facing text: "Add password", not "Create new
  credential entry".
