import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

function pngSize(rel) {
  const bytes = readFileSync(join(ROOT, rel));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${rel} is not a PNG`);
  return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20) };
}

test('manifest lists installable app details and real icon files', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.short_name, 'SecureVault');
  assert.ok(manifest.name.startsWith('SecureVault'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
  assert.ok(manifest.icons.length >= 3);

  const listed = manifest.icons.map((icon) => {
    assert.equal(icon.type, 'image/png');
    assert.doesNotMatch(icon.src, /^(https?:)?\/\//, 'icons must be local files');
    assert.ok(existsSync(join(ROOT, icon.src)), `missing icon ${icon.src}`);
    const { w, h } = pngSize(icon.src);
    assert.equal(`${w}x${h}`, icon.sizes, `${icon.src} has the wrong size`);
    return `${icon.sizes} ${icon.purpose || 'any'}`;
  });
  assert.ok(listed.includes('192x192 any'));
  assert.ok(listed.includes('512x512 any'));
  assert.ok(listed.includes('512x512 maskable'));
});

test('service worker caches every app file and stays on the same site', () => {
  const sw = read('sw.js');
  const listMatch = sw.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  assert.ok(listMatch, 'APP_SHELL list not found');
  const entries = [...listMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.equal(new Set(entries).size, entries.length, 'APP_SHELL has duplicates');

  for (const entry of entries) {
    assert.doesNotMatch(entry, /^(https?:)?\/\//, 'only local files may be cached');
    assert.doesNotMatch(entry, /\.\./, 'cached paths stay inside the app folder');
    if (entry === './') continue;
    assert.ok(statSync(join(ROOT, entry)).isFile(), `APP_SHELL file is missing: ${entry}`);
  }
  for (const required of ['index.html', 'styles.css', 'manifest.webmanifest', 'favicon.svg', 'js/app.js', 'js/crypto.js', 'js/vault.js']) {
    assert.ok(entries.includes(required), `APP_SHELL should include ${required}`);
  }

  assert.match(sw, /const CACHE_NAME = 'securevault-shell-v\d+';/);
  assert.match(sw, /addEventListener\('install'/);
  assert.match(sw, /addEventListener\('activate'/);
  assert.match(sw, /addEventListener\('fetch'/);
  assert.match(sw, /request\.method !== 'GET'/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
});

test('new service worker waits for the Reload button instead of taking over', () => {
  const sw = read('sw.js');
  const installBlock = sw.match(/addEventListener\('install'[\s\S]*?\n\}\);/);
  assert.ok(installBlock, 'install handler not found');
  assert.doesNotMatch(installBlock[0], /skipWaiting/, 'a new worker must not skip waiting on install');
  assert.match(sw, /addEventListener\('message'/);
  assert.match(sw, /event\.data\.type === 'SKIP_WAITING'/);
  const messageBlock = sw.match(/addEventListener\('message'[\s\S]*?\n\}\);/);
  assert.match(messageBlock[0], /self\.skipWaiting\(\)/);
});

test('update bar is in the page and the app waits for the user to reload', () => {
  const html = read('index.html');
  assert.match(html, /id="update-bar"[^>]*\bhidden\b/);
  assert.match(html, /A new version of SecureVault is ready\./);
  assert.match(html, /<button[^>]*id="update-reload"[^>]*>Reload<\/button>/);

  const app = read('js/app.js');
  assert.match(app, /updatefound/);
  assert.match(app, /worker\.state === 'installed' && navigator\.serviceWorker\.controller/);
  assert.match(app, /addEventListener\('controllerchange'/);
  assert.match(app, /if \(reloadRequested\) globalThis\.location\.reload\(\)/);
  assert.match(app, /waiting\.postMessage\(\{ type: 'SKIP_WAITING' \}\)/);
});

test('version numbers agree across package.json, the web app and Android', () => {
  const pkg = JSON.parse(read('package.json'));
  const gradle = read('android/app/build.gradle.kts');
  const gradleVersion = gradle.match(/versionName = "([0-9.]+)"/)?.[1];
  const gradleCode = gradle.match(/versionCode = (\d+)/)?.[1];
  assert.ok(gradleVersion, 'versionName not found in build.gradle.kts');
  assert.equal(pkg.version, gradleVersion, 'package.json version must match the Android app version');
  assert.equal(gradleCode, '2', 'versionCode should be 2 for the 1.1.0 build');
  assert.ok(read('js/app.js').includes(`const APP_VERSION = '${gradleVersion}'`), 'app.js APP_VERSION must match');
});

test('README explains the cache version rule and names the current cache', () => {
  const readme = read('README.md');
  assert.match(readme, /Cache version rule/);
  assert.match(readme, /bump the number in `CACHE_NAME`/i);
  assert.match(readme, /Never reuse an old name/);
  const name = read('sw.js').match(/const CACHE_NAME = '(securevault-shell-v\d+)'/)[1];
  assert.ok(readme.includes(name), `README should mention the current cache name ${name}`);
});

test('page links the manifest and allows the worker under the CSP', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="assets\/icons\/apple-touch-icon\.png">/);
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(csp, 'CSP meta tag not found');
  assert.match(csp[1], /worker-src 'self'/);
  assert.match(csp[1], /manifest-src 'self'/);
  assert.match(csp[1], /connect-src 'none'/);
  assert.match(csp[1], /object-src 'none'/);
  assert.doesNotMatch(csp[1], /https?:/);
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//, 'page must not load files from other sites');
  const { w, h } = pngSize('assets/icons/apple-touch-icon.png');
  assert.equal(`${w}x${h}`, '180x180');
});

test('app registers the service worker but skips it inside the Android shell', () => {
  const app = read('js/app.js');
  assert.match(app, /navigator\.serviceWorker\.register\('sw\.js'\)/);
  assert.match(app, /if \(globalThis\.SecureVaultAndroid\) return;/);
  assert.match(app, /'serviceWorker' in navigator/);
  assert.match(app, /registerOfflineWorker\(\);/);
  assert.ok(app.includes("getElementById('update-bar')"));
  assert.ok(app.includes("getElementById('update-reload')"));
});

test('local server sends the manifest with the right file type', () => {
  const server = read('server.mjs');
  assert.match(server, /'\.webmanifest': 'application\/manifest\+json; charset=utf-8'/);
  assert.match(server, /'\.js': 'text\/javascript; charset=utf-8'/);
});

test('Android assets include the same manifest, worker and icons', () => {
  const assets = 'android/app/src/main/assets/www';
  const files = [
    'manifest.webmanifest',
    'sw.js',
    'assets/icons/icon-192.png',
    'assets/icons/icon-512.png',
    'assets/icons/icon-maskable-512.png',
    'assets/icons/apple-touch-icon.png',
  ];
  for (const rel of files) {
    assert.ok(existsSync(join(ROOT, assets, rel)), `${assets}/${rel} is missing. Run bash android/sync-web.sh`);
    assert.ok(
      readFileSync(join(ROOT, assets, rel)).equals(readFileSync(join(ROOT, rel))),
      `${assets}/${rel} is out of date. Run bash android/sync-web.sh`,
    );
  }
});
