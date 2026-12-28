# SecureVault — Android app

This folder is a complete Android Studio project (Java + WebView) that wraps the
SecureVault web app. All web files are bundled inside the APK, so the app runs
fully offline. The app requests **no permissions at all** and has **no INTERNET
permission**.

- **App name:** SecureVault
- **Package name:** `com.suman.securevault`
- **Minimum Android version:** Android 7.0 (API 24)
- **Target / compile SDK:** Android 14 (API 34)
- **Build tools:** Android SDK Build-Tools 34.0.0, JDK 17, Gradle 8.7, Android Gradle Plugin 8.5.2

## What is inside

```text
android/
├── settings.gradle.kts          Project settings
├── build.gradle.kts             Plugin version (AGP 8.5.2)
├── gradle.properties            Gradle memory and Android settings
├── gradlew / gradlew.bat        Gradle wrapper scripts
├── gradle/wrapper/              Wrapper config (Gradle 8.7)
├── sync-web.sh                  Copies the web app into the Android assets
├── keystore.properties          Release signing settings (local only, not in git)
├── keystore/                    Release signing key (local only, not in git)
└── app/
    ├── build.gradle.kts         App module: signing, SDK versions, build types
    ├── proguard-rules.pro       Keep rules for the JavaScript bridge
    └── src/main/
        ├── AndroidManifest.xml  No permissions, single activity
        ├── assets/www/          Bundled copy of the web app
        │   ├── index.html
        │   ├── styles.css
        │   ├── favicon.svg
        │   ├── manifest.webmanifest
        │   ├── sw.js
        │   ├── js/app.js, js/crypto.js, js/vault.js
        │   └── assets/
        │       ├── fonts/*.woff2
        │       └── icons/*.png
        ├── java/com/suman/securevault/
        │   └── MainActivity.java   WebView shell, local asset server,
        │                           file picker, backup save, clipboard bridge
        └── res/
            ├── drawable/            Adaptive icon (shield + gradient)
            ├── mipmap-*/            Launcher icons (all densities, normal + round)
            └── values/              Name, colors, dark theme
```

## How the Android parts work

- **Offline WebView.** `MainActivity` serves the bundled files from
  `https://appassets.androidplatform.net/assets/www/` with
  `shouldInterceptRequest`. That is a secure origin, so the Web Crypto API
  (PBKDF2 + AES-256-GCM) and the async Clipboard API work inside the WebView.
  The app has no `INTERNET` permission, so it cannot use the network at all.
  All fonts and assets are local.
- **Same web app.** The same `index.html`, `styles.css`, `js/app.js`,
  `js/crypto.js` and `js/vault.js` run inside the WebView. `js/app.js` has a few
  small optional hooks: when `window.SecureVaultAndroid` exists, the app uses the
  Android clipboard, the system file picker for export and import, and an idle
  check on resume. In a normal browser these hooks do nothing. The page also
  skips service worker registration inside the Android shell, because the files
  are already on the device.
- **Storage.** The encrypted vault stays in the WebView `localStorage` under
  `securevault.vault.v1`, in the app's private data. It survives closing,
  restarting and rotating the phone. The master password and the key are never
  written to disk. `android:allowBackup="false"` keeps the encrypted vault out
  of Android cloud backup and `adb backup`.
- **Export and import.** Export uses the JavaScript bridge
  `SecureVaultAndroid.saveBackup(name, json)`. Android opens the system
  "Save file" screen (`ACTION_CREATE_DOCUMENT`), and the encrypted backup is
  written to the place the user picks. Import uses the page's
  `<input type="file">`; the WebView file chooser (`onShowFileChooser`) opens
  the system file picker (`ACTION_OPEN_DOCUMENT`) and gives the selected backup
  to the page, which validates it and asks for the backup's master password.
- **Clipboard.** Copy buttons call `SecureVaultAndroid.copyText(text)`, which
  puts the value on the Android clipboard. The clipboard clear timer calls
  `SecureVaultAndroid.clearClipboardIf(text)`, which clears the clipboard only
  when it still holds the copied value.
- **Auto-lock.** The in-page idle timer handles inactivity while the app is on
  screen. Timers do not run while the app is in the background, so
  `onResume()` asks the page to check the idle time
  (`SecureVaultNative.checkIdle()`). If the auto-lock time has passed, the vault
  locks and the master password is needed again. If the app process is killed,
  the key is gone and the app opens on the lock screen.
- **Screenshots.** The window uses `FLAG_SECURE`, so vault content is hidden in
  the recent-apps preview and cannot be captured by screenshots or screen
  recording.
- **Saved website links.** The "open website" buttons send `http`/`https` links
  to the phone browser with `ACTION_VIEW`. The browser is a separate app; the
  SecureVault app itself still has no network access.
- **Rotation and screen sizes.** The activity handles rotation itself
  (`configChanges`), so the page is not reloaded. The web app has responsive
  layouts for small and large phones.
- **Back navigation.** Back goes through the WebView history first (hash
  routes), then leaves the app.
- **Branding.** Adaptive launcher icon (Android 8+) with the purple-to-blue
  gradient and white shield from `favicon.svg`, plus PNG icons for Android 7.x,
  a dark navy status/navigation bar, and the same dark + light web themes.

## Install the APK on a phone

The built APKs are in the project at:

- `dist/SecureVault-1.0.0-release.apk` — release build, signed with the project's release key.
- `dist/SecureVault-1.0.0-debug.apk` — debug build, signed with the debug key.

### Option A — copy the file (no computer tools needed)

1. Send the APK to your phone (for example by email, Google Drive, or a USB cable).
2. Open the APK with your phone's **Files** app.
3. Android asks to allow **Install unknown apps** for the app you opened it
   with. Turn the option on, then go back.
4. Tap **Install**. If Play Protect warns about an unknown app, choose
   **Install anyway**.
5. Open **SecureVault** from the app list.

### Option B — install with ADB from a computer

1. On the phone, turn on **Developer options → USB debugging**.
2. Connect the phone by USB and run:

```bash
adb install -r dist/SecureVault-1.0.0-release.apk
```

To switch between the debug and release build, uninstall the old one first
(`adb uninstall com.suman.securevault`) because they use different signing keys.

## Build the APK again

### In Android Studio

1. Install **Android Studio** (free) and **JDK 17** (bundled with recent
   Android Studio).
2. Open the `android` folder in Android Studio.
3. Let Gradle sync download Android SDK 34 and Build-Tools 34.0.0 when asked.
4. Build with **Build → Build App Bundle(s) / APK(s) → Build APK(s)** for a
   debug APK, or use **Build → Generate Signed App Bundle / APK → APK** for a
   release APK (choose the existing key in `android/keystore/` or a new one).
5. The APK is written to `android/app/build/outputs/apk/`.

### From the command line

You need JDK 17 and Android SDK Platform 34 + Build-Tools 34.0.0. Point
`ANDROID_HOME` to your SDK, or create `android/local.properties` with
`sdk.dir=/path/to/Android/Sdk`.

```bash
cd android
./gradlew assembleDebug     # android/app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease   # android/app/build/outputs/apk/release/app-release.apk
```

### Release signing key

The release APK is signed with `android/keystore/securevault-release.jks`. The
key and `android/keystore.properties` are local files and are **not** in git.
Keep a backup of them: Android only installs updates signed with the same key.

If you build on another computer without that key, create a new key:

```bash
keytool -genkeypair -keystore android/keystore/securevault-release.jks \
  -alias securevault -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties`:

```properties
storeFile=keystore/securevault-release.jks
storePassword=YOUR_PASSWORD
keyAlias=securevault
keyPassword=YOUR_PASSWORD
```

Without `keystore.properties`, the release build still works but is signed with
the debug key (installable for testing, not for store upload).

## After changing the web app

The Android app runs a copy of the web files in
`android/app/src/main/assets/www/`. After you edit `index.html`, `styles.css`,
`js/*.js` or the fonts in the repository root, refresh the copy and rebuild:

```bash
bash android/sync-web.sh
cd android && ./gradlew assembleRelease
```

Then copy the new APK from `android/app/build/outputs/apk/release/app-release.apk`
to `dist/SecureVault-1.0.0-release.apk` if you keep the `dist` copy up to date.

## What was checked, and what was not

Checked:

- `./gradlew assembleDebug assembleRelease` succeeds.
- The built release APK is signed, and its manifest lists **no permissions**
  (no `android.permission.INTERNET`).
- The APK contains the bundled web files (`assets/www/...`).
- `npm test` (42 tests) and `node --check js/app.js` pass after adding the
  Android hooks.

Not checked:

- The APK was not installed or run on a real phone or an emulator. The WebView
  flows (unlock, export, import, clipboard, auto-lock on resume, back button)
  were not tested on a device.
- Android 7.x PNG launcher icons were not viewed on a device.
