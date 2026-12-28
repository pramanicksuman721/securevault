# SecureVault Privacy Policy

Last updated: 28 December 2026

SecureVault is an offline-first password manager that runs entirely in your browser. This policy explains, in plain words, what SecureVault does with your data: **nothing leaves your browser**.

## 1. What SecureVault stores

SecureVault stores only these two items in your browser's `localStorage` for the site you opened it from:

1. **`securevault.vault.v1`** — one encrypted blob that contains your passwords and secure notes. It includes the encryption parameters (PBKDF2 salt and round count, AES-GCM nonce) and the ciphertext. It does **not** include your master password or any plaintext password, note, title, username or website.
2. **`securevault.settings.v1`** — small, non-sensitive preferences: theme (`dark` or `light`), auto-lock time in seconds, clipboard clear time in seconds and the time of your last backup export.
3. **Browser cache for offline use** — when you open SecureVault as a web app, a service worker (`sw.js`) stores a copy of the app's own files in the browser's Cache Storage so it opens offline: the page, styles, scripts, fonts, icons and manifest. This cache never holds vault data, passwords, notes, usernames or settings. Clearing this site's data removes it. Inside the Android app the service worker is not used.

Nothing else is stored. There are no cookies and no IndexedDB records.

## 2. What SecureVault collects

**Nothing.** SecureVault has:

- no accounts and no sign-up;
- no analytics, telemetry, crash reporting or tracking pixels;
- no advertising;
- no third-party scripts, fonts, images or stylesheets (fonts are bundled with the app);
- no backend server and no API calls.

The app makes **no network requests** to send or fetch your data. Its Content Security Policy blocks page connections (`connect-src 'none'`). Your vault never leaves your device through SecureVault. The only network requests are the browser downloading SecureVault's own files from the same website on your first visit and when an update is released. After that, the service worker serves them from the browser cache.

## 3. How your data is protected

- Your passwords and notes are encrypted with AES-256-GCM using the browser's Web Crypto API before they are saved.
- The encryption key is derived from your master password with PBKDF2-HMAC-SHA-256 and 600,000 iterations, using a random 16-byte salt for your vault.
- Every save uses a new random 12-byte nonce.
- The derived key is not extractable by page scripts and lives only in memory while the vault is unlocked. When you lock the vault or auto-lock fires, the key and decrypted data are dropped from memory.
- Your master password is never stored anywhere. SecureVault cannot recover it.

## 4. Who can see your data

- **You**, while the vault is unlocked in this browser.
- **Anyone who can use your unlocked browser profile or device** while the vault is unlocked.
- **Anyone who has your exported backup file and knows its master password.** Exported backups stay encrypted, but the backup is only as strong as its master password.
- **The developer and any third party: no one.** SecureVault does not receive, collect or transmit your data in any form.

## 5. Export and import

- **Export** creates an encrypted backup file in your browser and downloads it to the location you choose. The file contains the encrypted vault blob only. It does not contain your master password.
- **Import** reads a backup file that you choose in the file picker. It is checked and decrypted in your browser with the backup's master password. Nothing is uploaded.
- You control where these files are saved and who can access them.

## 6. Clipboard

When you press a copy button (username, password, generated password or note), the value is written to your device clipboard so you can paste it. It is written only by your explicit action. SecureVault tries to clear the clipboard after the time set in Settings (default 20 seconds) **when your browser allows clipboard access**. SecureVault cannot guarantee that other apps will not read the clipboard while the value is there. Avoid copying passwords on shared devices.

## 7. Deleting your data

- **Clear vault** (Settings → Danger zone) deletes `securevault.vault.v1` from this browser. You must type `DELETE` to confirm.
- Clearing this site's data in your browser settings also deletes the vault and the settings.
- Uninstalling the browser or deleting the browser profile deletes the data.
- Deleting an exported backup file from your device deletes that copy. SecureVault cannot delete files you already downloaded.
- Deleted data cannot be recovered without an exported backup and its master password.

## 8. Children's privacy

SecureVault does not collect personal information from anyone, including children.

## 9. Changes to this policy

If this policy changes, the updated text will appear in this file in the project repository, with a new "Last updated" date.

## 10. Contact

Questions or reports about privacy can be sent through the project's GitHub issues page:

https://github.com/pramanicksuman721/securevault/issues

Please do not include real passwords or vault contents in an issue.

## 11. Important limitation

SecureVault has **not been independently security-audited**. It uses standard Web Crypto algorithms and automated tests, but it is provided as-is under the MIT License, without warranty. Keep an encrypted backup of anything you cannot afford to lose. Use a strong, unique master password that you do not use for any other account.
