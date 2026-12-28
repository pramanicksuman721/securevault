# SecureVault — Password Manager

![Tests](https://github.com/pramanicksuman721/securevault/actions/workflows/test.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Dependencies: none](https://img.shields.io/badge/dependencies-0-brightgreen.svg)
![Works offline](https://img.shields.io/badge/works-offline-success.svg)
![Platforms: Web and Android](https://img.shields.io/badge/platforms-web%20%2B%20android-8b5cf6.svg)

SecureVault is a complete, offline-first password manager for the browser. It keeps your passwords and private notes encrypted with **AES-256-GCM** in this browser, and it never sends your data anywhere.

It is built with plain HTML, CSS and JavaScript (ES modules) on top of the browser's **Web Crypto API**. There is no framework, no build step, no backend and no account to create. You can install it as an app from the browser, with no APK.

**Try it online:** [pramanicksuman721.github.io/securevault](https://pramanicksuman721.github.io/securevault/). The web app runs fully in your browser.

![SecureVault dashboard](docs/screenshots/dashboard-dark.png)

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Screenshots](#screenshots)
- [How SecureVault protects your data](#how-securevault-protects-your-data)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Android app](#android-app)
- [Security](#security)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Master password vault.** Create a vault with one master password. Nothing opens without it. Wrong passwords, changed vault data and broken backups are rejected by AES-GCM authentication.
- **Dashboard.** Total saved passwords, strong passwords, weak passwords, reused passwords, favourite credentials, recently added passwords and a security health score (0–100), all with links into the right page. A backup reminder shows when the vault has never been exported or the last backup is more than 30 days old.
- **Password vault.** Add, edit and delete passwords with name, website, username or email, password, category, notes, favourite flag and creation date. Search instantly, filter by category, copy usernames and passwords, reveal a password for 20 seconds, open the saved website and mark favourites.
- **Password generator.** Length slider (8–64), upper case, lower case, numbers, symbols, "exclude similar characters", 1–10 passwords at a time, copy buttons and a strength indicator. Uses `crypto.getRandomValues` with rejection sampling.
- **Security Check.** Local analysis that finds weak passwords, reused passwords, passwords older than 180 days, duplicate credentials and missing website or username. Shows a health score, an explanation of each issue and one-click editing. Passwords are never sent to a third-party service.
- **Secure Notes.** Create, edit, delete and search private notes, organise them by category, and copy them. Note content is encrypted with the same vault key as passwords.
- **Settings.** Change the master password (re-encrypts with a new key, salt and nonce), dark and light themes, auto-lock time, clipboard clear time, encrypted export and import, vault information, privacy summary and a clear-vault option with a typed confirmation.
- **Help & Support.** Built-in answers, privacy policy summary and security tips.
- **User experience.** Loading indicators, success and error toasts, empty-state illustrations, confirmation dialogs, inline form validation, focus-trapped dialogs, keyboard accessibility, reduced-motion support and responsive layouts for desktop, tablet and phone.
- **Two themes.** Premium dark navy with purple and blue accents, plus a light theme. Fonts are bundled, so the app works offline.
- **Installable web app.** Open SecureVault in a browser and install it: click the install icon in the address bar in Chrome, Edge or Brave, choose **Install app** in Chrome on Android, or use **Share → Add to Home Screen** in Safari on iPhone and iPad. It opens in its own window. A service worker keeps the app files in the browser, so after the first visit it works offline with no APK and no network. When a newer version is ready, a bar at the bottom offers a **Reload** button.

## Quick start

You need [Node.js](https://nodejs.org) 18 or newer. There are no dependencies to install to run the app. The browser tests use Playwright; see [Testing](#testing).

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

To use another port:

```bash
PORT=8080 npm start
```

The server listens on `127.0.0.1` only. Set the `HOST` environment variable if you really need to listen on another address.

`server.mjs` is a small static server built only on Node's standard modules. Any HTTPS or localhost static server works too, because the Web Crypto API needs a secure context. Opening `index.html` straight from `file://` is not supported.

Then:

1. Choose a master password (at least 8 characters). Use something long and unique. SecureVault cannot recover it.
2. Add your first password from **Dashboard → Add password** or **All Passwords → Add password**.
3. Try the **Password Generator**, check the **Security Check**, and save a private note in **Secure Notes**.

### Install it as an app (optional)

SecureVault is an installable web app (a PWA). It needs no app store and no APK.

1. Open SecureVault in your browser once while you are online, for example at [pramanicksuman721.github.io/securevault](https://pramanicksuman721.github.io/securevault/) or on your own `http://localhost:3000`.
2. Install it:
   - **Chrome, Edge or Brave on a computer:** click the install icon in the address bar, or open the browser menu and choose **Install SecureVault**.
   - **Chrome on Android:** open the menu and choose **Install app** (or **Add to Home screen**).
   - **Safari on iPhone or iPad:** tap **Share**, then **Add to Home Screen**.
3. Open it from your app list or home screen. It runs in its own window.

What changes when you install it:

- **It works offline.** On the first visit, `sw.js` (the service worker) saves a copy of the app's own files in your browser. After that, the app opens with no network connection.
- **Your vault stays where it was.** It is still stored in this browser on this device. Installing does not sync or upload it.
- **Updates wait for you.** When a new version is published and you open the app online, the browser downloads it in the background. A bar at the bottom says **A new version of SecureVault is ready.** with a **Reload** button. Nothing changes until you click it. Reloading locks the vault, so you enter your master password again.
- **Uninstalling** removes the app window and its offline copy. Your vault stays in the browser unless you clear the site data.

Technical notes: the manifest is `manifest.webmanifest`. The service worker is `sw.js`. It is registered only over HTTPS or on localhost, and it is skipped inside the Android app (the files are already on the device there).

#### Cache version rule (for updates)

`sw.js` keeps the offline copy in a cache named by `CACHE_NAME` (`securevault-shell-v3` now). Browsers keep serving the files in that cache until a worker with a different name takes over.

- Change any cached file, or the `APP_SHELL` list: bump the number in `CACHE_NAME` by one (`v3` → `v4`).
- Add a new app file: add it to `APP_SHELL` and bump `CACHE_NAME`.
- Never reuse an old name.

When the browser finds a worker with a new name, that worker saves the new files and waits. The open page shows the update bar. After the user clicks **Reload**, the new worker starts, deletes the old caches, and the page reloads. If a cached file changes but `CACHE_NAME` does not, users keep the old file and the update bar never appears.

### Preview with sample data

The screenshots in this README were taken from the running app with sample data (the "Example Mail", "GitHub" and other demo entries). The demo master password used for those screenshots is not part of the code; your own vault starts empty.

## Screenshots

| Dark theme | Light theme |
| --- | --- |
| ![Dashboard dark](docs/screenshots/dashboard-dark.png) | ![Dashboard light](docs/screenshots/dashboard-light.png) |
| ![All Passwords](docs/screenshots/vault-dark.png) | ![Security Check](docs/screenshots/security-dark.png) |
| ![Password Generator](docs/screenshots/generator-dark.png) | ![Secure Notes](docs/screenshots/notes-dark.png) |
| ![Settings](docs/screenshots/settings-dark.png) | ![Lock screen](docs/screenshots/lock-screen.png) |

Mobile (390 px wide):

| Dashboard | All Passwords | Menu |
| --- | --- | --- |
| ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile vault](docs/screenshots/mobile-vault.png) | ![Mobile menu](docs/screenshots/mobile-menu.png) |

## How SecureVault protects your data

SecureVault uses established browser cryptography (Web Crypto API). It does not implement custom encryption.

| Part | What SecureVault does |
| --- | --- |
| Cipher | AES-256-GCM (`AES-GCM`, 256-bit key) for every vault save and export |
| Key derivation | PBKDF2-HMAC-SHA-256, **600,000 iterations**, with a unique random 16-byte salt per vault |
| Nonce | A new random 12-byte nonce for every encryption operation |
| Key handling | The key is a non-extractable `CryptoKey` with only `encrypt` and `decrypt` usages. It lives only in memory while the vault is unlocked. |
| Master password | Never stored. It is only used to derive the key. A wrong password fails the GCM authentication tag check. |
| Storage | One encrypted blob in `localStorage` under `securevault.vault.v1`. No plaintext passwords, usernames, notes or titles are stored. |
| Auto-lock | After the chosen time without activity the key and decrypted data are dropped from memory and the master password is needed again. |
| Visibility | Passwords are hidden by default. One password can be revealed at a time and hides again after 20 seconds. Revealed state is cleared on navigation and lock. |
| Clipboard | Copy buttons use the asynchronous Clipboard API, with a fallback. Copied values are cleared after the chosen time when the browser allows clipboard access. |
| Network | No `fetch`, no `XMLHttpRequest`, no WebSocket, no external fonts or scripts. The page's Content Security Policy sets `connect-src 'none'`, `script-src 'self'` and `worker-src 'self'`. |
| Offline copy (service worker) | `sw.js` saves a copy of the app's own files (page, styles, scripts, fonts, icons and manifest) in the browser's cache, so the app opens offline. It never caches vault data, never reads passwords, and ignores requests to other websites. |
| Backup | Exported backups contain the same encrypted blob (still encrypted). Import checks the file structure, rejects broken files and needs the backup's master password. |
| Logs | The app writes nothing sensitive to the console. |

### Vault file format

The stored value and the exported backup both wrap this object:

```json
{
  "format": "securevault",
  "version": 1,
  "kdf": { "name": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "<base64, 16 bytes>" },
  "cipher": { "name": "AES-GCM", "keyBits": 256, "iv": "<base64, 12 bytes>" },
  "ciphertext": "<base64 ciphertext + GCM tag of the JSON vault>",
  "updatedAt": "2026-01-01T00:00:00.000Z"
}
```

An exported backup file is:

```json
{
  "format": "securevault-backup",
  "version": 1,
  "app": "SecureVault",
  "exportedAt": "2026-01-01T00:00:00.000Z",
  "vault": { "...the encrypted vault blob above..." }
}
```

The decrypted vault holds `{ version, createdAt, updatedAt, items: [...], notes: [...] }`. The decrypted data is validated and cleaned on every load and import.

### Honest limits

- This project has **not been independently security-audited**. It uses standard Web Crypto algorithms and has automated tests, but it is not a certified product. Do not make it your only copy of a password you cannot afford to lose.
- If you forget your master password, the vault **cannot be recovered**. There is no back door and no reset.
- Anyone with access to your unlocked browser profile, or malicious code running in the page or browser, can read what is decrypted while the vault is unlocked.
- Clearing your browser site data deletes the encrypted vault. Keep an encrypted backup.
- The exported backup is only as strong as its master password. Use a strong master password.
- Strength estimates in the app are heuristics (length × character variety with simple pattern penalties), not a real cracking measurement.

See [PRIVACY.md](PRIVACY.md) for the privacy policy.

## Testing

### Automated unit tests

```bash
npm test
```

This runs the Node test runner (`node --test`). 46 tests cover:

- **Cryptography (`tests/crypto.test.mjs`):** Base64 helpers, random bytes, unbiased random integers, non-extractable key, encrypt/decrypt round-trip, tamper detection, wrong-password rejection, unique salt and nonce per vault, default 600,000 iterations, blob validation, password strength analysis, generator length and character sets, exclude-similar, uniqueness, option validation and entropy estimates.
- **Vault logic (`tests/vault.test.mjs`):** Item and note validation, add/edit/delete/favourite, password-changed date tracking, search and filters, weak/reused/outdated/duplicate/missing analysis, health score, backups (encrypted only, rejects broken files), data cleaning, settings validation, backup reminder timing, master password change (old password rejected, new password works), idle timer behaviour.
- **Installable web app (`tests/pwa.test.mjs`):** Manifest fields and that every icon file exists at the listed size, every file in the service worker's offline list exists and stays local, the worker only handles same-site GET requests, the page links the manifest and allows the worker in its security policy, a new worker waits for the Reload message instead of taking over, the update bar is in the page and the app only reloads after a click, the README explains the cache version rule and names the current cache, version numbers agree in package.json, the app and Android, the app registers the worker but skips it in the Android shell, the local server sends the right manifest type, and the Android asset copies match the root files.

### Browser tests (Playwright)

`e2e/app.pw.mjs` drives a real Chromium browser through the main flows. The test package is only for development and CI; the app itself still has no runtime dependencies.

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

`playwright.config.js` starts the local server on port 4173 and stops it afterwards. To use a browser that is already installed, set `PW_CHANNEL=msedge` (or `chrome`).

The 7 browser tests cover:

- **Create, add, edit, delete:** create a vault, add a password, see it in the list, edit its name and password, delete it with confirmation, and check the empty state.
- **Lock and unlock:** lock the vault, check that a wrong master password is refused, and unlock again with the right one.
- **Backup reminder:** see the reminder, export the backup, check that the reminder goes away and the date shows in Settings, and check that the downloaded file is encrypted and holds no plain text.
- **Offline reload:** wait for the service worker, cut the network, reload, and check that the app opens with its styles.
- **Update notice:** serve a temporary copy of the app, change the cache name, ask the browser to check for updates, check that the bar says a new version is ready, click **Reload**, and check that the page reloads with the new cache in use.
- **Android export:** act like the Android shell, click Export backup, check that the reminder stays until the shell reports the result, keep it on a failed save, and clear it only on success.
- **New vault after clear:** export a backup, clear the vault, create a new vault, and check that the reminder says "No backup saved yet" again.

GitHub Actions runs these tests on every push in the `browser` job of `.github/workflows/test.yml`, next to the unit tests.

### Manual browser checks

The app was also tested by hand in Chromium, end to end:

- Create a vault: short password, mismatch and unchecked acknowledgement are rejected; the vault is created and the dashboard loads.
- Stored data contains only the encrypted blob (no master password, no plaintext password fields).
- Add a password (empty fields and bad URLs are rejected; "Generate" fills a strong password), edit a password, delete with confirmation, cancel with Escape.
- Search, category filter, category cards, favourites toggle, reveal and hide, copy toasts.
- Password generator: slider, all character options, exclude similar, multiple passwords, all-off error, copy.
- Security Check: weak, reused, duplicate and missing information are detected with the expected counts and score; issue cards scroll to their sections.
- Secure notes: validation, add, expand, search, edit, copy, delete with confirmation.
- Settings: theme switch, auto-lock option, clipboard option, change master password (wrong current password rejected, old password then fails to unlock, new password works, salt and nonce changed).
- Auto-lock: with "1 minute" selected, the vault locks after one minute without activity.
- Export: encrypted backup downloads with no plaintext. Import: non-JSON, wrong format, damaged structure and tampered ciphertext are rejected; wrong backup password is rejected; cancel keeps the current vault; confirm replaces it.
- Clear vault: confirmation needs the typed word `DELETE`; the encrypted vault is removed and settings stay.
- Keyboard: focus moves into dialogs, Tab and Shift+Tab stay inside the dialog, Escape closes it and returns focus to the button that opened it.
- Responsive: all pages have no horizontal overflow at 390 px wide; desktop screenshots were taken at 1440 × 900.

- Installable web app: the app loaded from a local server, the service worker became active and cached the 15 app files, then the server was stopped. A reload still opened the app (title, lock screen, styles and fonts) with no network.

Not tested: the install prompt itself in Chrome, Edge, Safari or on a real phone; Firefox; screen readers; and an on-device Android build (see below).

## Project structure

```text
securevault/
├── index.html              Page shell, lock screen, app shell, modals and toast roots
├── styles.css              Themes, components, animations and responsive layouts
├── favicon.svg             Shield icon
├── manifest.webmanifest    Web app manifest (name, icons, standalone display)
├── sw.js                   Service worker: caches the app files for offline use; new versions wait for Reload
├── js/
│   ├── crypto.js           PBKDF2, AES-GCM, strength estimate, secure generator, backup blob helpers
│   ├── vault.js            Items, notes, search, security analysis, backup files, settings, idle timer
│   └── app.js              State, routing, views, dialogs, events and persistence
├── assets/fonts/           Bundled Manrope, Space Grotesk and JetBrains Mono (SIL OFL 1.1)
├── assets/icons/           App icons for install and home screen (192, 512, maskable, Apple touch)
├── docs/screenshots/       Real screenshots of the running app
├── tests/
│   ├── crypto.test.mjs
│   ├── pwa.test.mjs
│   └── vault.test.mjs
├── e2e/
│   └── app.pw.mjs          Playwright browser tests for the main flows
├── server.mjs              Zero-dependency static server (Node 18+)
├── playwright.config.js    Playwright settings (local server on port 4173, Chromium)
├── package.json            npm start, npm test and npm run test:e2e scripts
├── PRIVACY.md              Privacy policy
├── SECURITY.md             Security policy and how to report a problem
├── CONTRIBUTING.md         How to help with the project
├── LICENSE                 MIT License
└── README.md
```

## Storage and migrations

- `securevault.vault.v1` — the encrypted vault blob.
- `securevault.settings.v1` — non-sensitive settings: theme, auto-lock seconds, clipboard clear seconds and the last backup time.
- `securevault-shell-v3` — Cache Storage kept by `sw.js`: a copy of the app's own files for offline use. It holds no vault data. Older cache names (such as `securevault-shell-v1` and `securevault-shell-v2`) are deleted when a new worker starts.

The `version` fields in the vault blob, backup file and decrypted data are checked on load. Unknown versions and unsupported KDF or cipher settings are rejected with a clear message. Decrypted data is normalised by `sanitizeVault()` (missing fields filled, invalid entries dropped, unknown categories mapped to "Other"), which acts as a migration step for data saved by older builds.

## Android app

The `android/` folder is a complete Android Studio project (Java + WebView) that wraps this web app. All web files are bundled in the APK, the app works fully offline, and its manifest requests **no permissions at all** (no `INTERNET` permission).

Built APKs:

- `dist/SecureVault-1.0.0-release.apk` — release build, signed with the project's release key (`com.suman.securevault`, version 1.0.0, Android 7.0+).
- `dist/SecureVault-1.0.0-debug.apk` — debug build, signed with the debug key.

How it works:

1. **Asset origin.** The bundled files are served from `https://appassets.androidplatform.net/assets/www/` with `shouldInterceptRequest`. This is a secure origin, so Web Crypto (`crypto.subtle`) and the async Clipboard API work inside the WebView. All fonts are local.
2. **Storage.** The encrypted vault stays in the WebView `localStorage`, in the app's private data, and survives restarts and rotation. Rotation is handled by the activity (`configChanges`), so the page is not reloaded. `allowBackup` is off, so the vault is not copied to cloud backup.
3. **Export and import.** A small JavaScript bridge (`window.SecureVaultAndroid.saveBackup`) saves the encrypted backup through the system "Save file" screen. Import uses `<input type="file">`, and the WebView file chooser opens the system file picker. In a normal browser these hooks do nothing.
4. **Clipboard.** Copy buttons use the Android clipboard through the bridge, and the clear timer clears the clipboard only when it still holds the copied value.
5. **Auto-lock.** The in-page timer locks after idle time on screen. When the app comes back from the background, `onResume` asks the page to check the idle time, so an expired vault locks. If the process is killed, the key is gone and the lock screen returns.
6. **Privacy.** The window uses `FLAG_SECURE`, so vault content is hidden from screenshots and the recent-apps preview. Saved website links open in the phone browser; the app itself has no network access.
7. **Build.** Minimum SDK 24, target/compile SDK 34, JDK 17, Gradle 8.7, Android Gradle Plugin 8.5.2. See [android/README.md](android/README.md) for build and install steps.

The APK was built and checked (signed, no permissions in the manifest, web assets inside the APK). It was **not** installed or run on a real phone or emulator, so the on-device WebView flows are not tested yet.

## Security

Please report security problems in private. Do not open a public issue for a vulnerability. See [SECURITY.md](SECURITY.md) for the steps.

## Contributing

Small fixes and clear bug reports are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to run the tests and send a change. Keep the app free of dependencies and keep all data on the device.

## License

MIT License. See [LICENSE](LICENSE).

Bundled fonts: Manrope, Space Grotesk and JetBrains Mono, under the SIL Open Font License 1.1.
