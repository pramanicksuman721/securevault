#!/usr/bin/env bash
# Copies the web app files from the repository root into the Android assets.
# Run this after you change index.html, styles.css, js/*.js or the fonts.
set -euo pipefail

cd "$(dirname "$0")/.."
DEST="android/app/src/main/assets/www"

rm -rf "$DEST"
mkdir -p "$DEST/js" "$DEST/assets/fonts"

cp index.html styles.css favicon.svg "$DEST/"
cp js/app.js js/crypto.js js/vault.js "$DEST/js/"
cp assets/fonts/*.woff2 "$DEST/assets/fonts/"

echo "Web assets copied to $DEST"
