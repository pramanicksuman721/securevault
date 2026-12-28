/*
 * SecureVault service worker.
 *
 * Saves a copy of the app's own files (HTML, CSS, JavaScript, fonts, icons)
 * in the browser's cache on the first visit. After that the app opens without
 * a network connection. It caches nothing else:
 *   - no vault data (passwords, notes, usernames) ever goes into the cache;
 *   - no request to another website is touched.
 *
 * IMPORTANT: bump CACHE_NAME below whenever any file in APP_SHELL changes, so
 * browsers pick up the new files. Old caches are deleted when the new worker starts.
 */

const CACHE_NAME = 'securevault-shell-v1';

// Files that make up the app. All paths are relative to this file.
const APP_SHELL = [
  './',
  'index.html',
  'styles.css',
  'favicon.svg',
  'manifest.webmanifest',
  'js/app.js',
  'js/crypto.js',
  'js/vault.js',
  'assets/fonts/manrope-latin.woff2',
  'assets/fonts/space-grotesk-latin.woff2',
  'assets/fonts/jetbrains-mono-latin.woff2',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
];

// Save the app files, then take over right away.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// Delete caches from older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Serve the app files from the cache first. Fall back to the network when a
// file is not in the cache (for example an old link to README.md or PRIVACY.md).
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Only the app's own files. Never read or cache another website.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html').then((page) => page || fetch(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
