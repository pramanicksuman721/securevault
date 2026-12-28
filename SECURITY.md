# Security Policy

SecureVault keeps all data on your device. There is no server and no account, so
there is no user data on the internet to leak. The code that protects your vault
still matters a lot, and reviews are welcome.

## Supported versions

| Version | Supported |
| --- | --- |
| 1.0.x | Yes |

## How to report a problem

Do **not** open a public issue for a security problem. Report it in private:

1. Go to the [Security tab](https://github.com/pramanicksuman721/securevault/security).
2. Click **Report a vulnerability**.
3. Describe the problem and the steps to reproduce it.

This uses GitHub private vulnerability reporting. Only the maintainer can see
your report.

Please include:

- What is wrong and why it matters.
- Exact steps to reproduce it, or a small proof of concept.
- The browser or Android version you used.
- Any idea you have for a fix.

Please do not attach a real vault or real passwords. Use test data.

## What to expect

- You get a reply as soon as possible, usually within a few days.
- If the report is valid, a fix is made and you get credit in the release notes
  unless you ask to stay anonymous.
- Please give the maintainer a reasonable time to fix the problem before you
  publish it.

This is a small volunteer project. There is no bug bounty or payment.

## In scope

- The cryptography code in `js/crypto.js`: key derivation, encryption,
  authentication, random number use and password generation.
- Vault storage, backup export and import, and data cleaning in `js/vault.js`.
- The web app in `js/app.js`, `index.html` and `styles.css`: for example script
  injection, unsafe links, data leaks in the page, or the lock and auto-lock
  logic.
- The Android app in `android/`: WebView settings, the JavaScript bridge, file
  handling and the manifest.

## Out of scope

- Weak master passwords chosen by the user. The app warns about them, but it
  cannot make them strong.
- Anyone who can read an unlocked browser profile or run malicious code on the
  unlocked device.
- Missing features, style issues or spelling mistakes. Open a normal issue for
  those.
- The limits listed in the README section "Honest limits".

## Good to know

- This project has not been independently audited.
- If you forget your master password, the vault cannot be recovered. This is by
  design, not a bug.
