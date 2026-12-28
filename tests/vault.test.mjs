import test from 'node:test';
import assert from 'node:assert/strict';

import { KDF_ITERATIONS, VaultError, createVaultBlob } from '../js/crypto.js';
import {
  AUTO_LOCK_OPTIONS,
  BACKUP_REMINDER_DAYS,
  CATEGORIES,
  DEFAULT_SETTINGS,
  NOTE_CATEGORIES,
  OUTDATED_DAYS,
  STORAGE_KEY,
  addItem,
  addNote,
  analyzeVault,
  backupStatus,
  changeMasterPassword,
  createBackup,
  createEmptyVault,
  createIdleTimer,
  deleteItem,
  deleteNote,
  filterItems,
  filterNotes,
  normalizeUrl,
  parseBackup,
  sanitizeSettings,
  sanitizeVault,
  searchItems,
  toggleFavorite,
  updateItem,
  updateNote,
  validateItem,
  validateNote,
} from '../js/vault.js';

const TEST_ITERATIONS = 100000;
const NOW = new Date('2026-06-01T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days, from = NOW) {
  return new Date(from.getTime() - days * DAY);
}

function seedVault() {
  let { data } = addItem(createEmptyVault(daysAgo(400)), {
    name: 'Example Mail',
    url: 'https://mail.example.com',
    username: 'suman@example.com',
    password: 'x9#Qm2$vL8@tR4!pW7&z',
    category: 'Personal',
    notes: 'Recovery codes are in the safe.',
    favorite: true,
  }, daysAgo(400));

  ({ data } = addItem(data, {
    name: 'Weak Site',
    url: 'weak.example.com',
    username: 'suman',
    password: 'password',
    category: 'Other',
  }, daysAgo(30)));

  ({ data } = addItem(data, {
    name: 'Shop One',
    url: 'https://shop.example.com',
    username: 'suman@example.com',
    password: 'Shared-Pass-2026!',
    category: 'Shopping',
  }, daysAgo(10)));

  ({ data } = addItem(data, {
    name: 'Shop Two',
    url: '',
    username: 'suman@example.com',
    password: 'Shared-Pass-2026!',
    category: 'Shopping',
  }, daysAgo(2)));

  const note = addNote(data, {
    title: 'Wi-Fi codes',
    content: 'Home network: ExampleNet',
    category: 'Personal',
  }, daysAgo(5));
  data = note.data;

  return data;
}

/* ------------------------------- items -------------------------------- */

test('validateItem requires a name and a password', () => {
  const empty = validateItem({});
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.password);
});

test('validateItem rejects bad URLs and too-long fields', () => {
  assert.ok(validateItem({ name: 'A', password: 'x', url: 'not a url' }).errors.url);
  assert.ok(validateItem({ name: 'A', password: 'x', url: 'javascript:alert(1)' }).errors.url);
  assert.ok(validateItem({ name: 'A', password: 'x', url: 'ftp://example.com' }).errors.url);
  assert.ok(validateItem({ name: 'x'.repeat(121), password: 'x' }).errors.name);
  assert.ok(validateItem({ name: 'A', password: 'x', notes: 'n'.repeat(2001) }).errors.notes);
  assert.ok(validateItem({ name: 'A', password: 'x', username: 'u'.repeat(257) }).errors.username);
});

test('validateItem normalises URLs and keeps passwords exact', () => {
  const result = validateItem({ name: 'Site', password: '  spaces  ', url: 'example.com/login', category: 'Work' });
  assert.equal(result.ok, true);
  assert.equal(result.value.url, 'https://example.com/login');
  assert.equal(result.value.password, '  spaces  ');
  assert.equal(result.value.category, 'Work');

  const fallback = validateItem({ name: 'Site', password: 'x', category: 'Unknown' });
  assert.equal(fallback.value.category, 'Other');
  assert.equal(result.value.favorite, false);
});

test('normalizeUrl handles common inputs', () => {
  assert.equal(normalizeUrl(''), '');
  assert.equal(normalizeUrl('example.com'), 'https://example.com/');
  assert.equal(normalizeUrl('http://example.com/path'), 'http://example.com/path');
  assert.equal(normalizeUrl('localhost:3000'), 'https://localhost:3000/', 'localhost is allowed for local tools');
  assert.equal(normalizeUrl('hello'), null);
  assert.equal(normalizeUrl('mailto:user@example.com'), null);
});

test('add, update, favourite and delete items', () => {
  let data = createEmptyVault(NOW);
  const added = addItem(data, { name: 'GitHub', url: 'github.com', username: 'suman', password: 'first-pass-1!' }, NOW);
  assert.equal(added.ok, true);
  assert.equal(added.item.name, 'GitHub');
  assert.equal(added.item.url, 'https://github.com/');
  assert.equal(added.item.createdAt, NOW.toISOString());
  assert.equal(added.item.passwordChangedAt, NOW.toISOString());
  data = added.data;
  assert.equal(data.items.length, 1);

  const later = new Date(NOW.getTime() + DAY);
  const edited = updateItem(data, added.item.id, {
    name: 'GitHub Work',
    url: 'github.com',
    username: 'suman',
    password: 'first-pass-1!',
    category: 'Work',
  }, later);
  assert.equal(edited.ok, true);
  assert.equal(edited.item.name, 'GitHub Work');
  assert.equal(edited.item.createdAt, NOW.toISOString());
  assert.equal(edited.item.updatedAt, later.toISOString());
  assert.equal(edited.item.passwordChangedAt, NOW.toISOString(), 'password did not change, so the date must not change');
  data = edited.data;

  const changedPassword = updateItem(data, added.item.id, {
    name: 'GitHub Work',
    url: 'github.com',
    username: 'suman',
    password: 'second-pass-2!',
    category: 'Work',
  }, new Date(NOW.getTime() + 2 * DAY));
  assert.equal(changedPassword.item.passwordChangedAt, new Date(NOW.getTime() + 2 * DAY).toISOString());
  data = changedPassword.data;

  const fav = toggleFavorite(data, added.item.id, later);
  assert.equal(fav.ok, true);
  assert.equal(fav.item.favorite, true);
  assert.equal(toggleFavorite(fav.data, added.item.id).item.favorite, false);

  const bad = updateItem(data, added.item.id, { name: '', password: '' }, later);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.password);

  const missing = updateItem(data, 'nope', { name: 'X', password: 'y' }, later);
  assert.equal(missing.ok, false);

  const removed = deleteItem(data, added.item.id, later);
  assert.equal(removed.ok, true);
  assert.equal(removed.data.items.length, 0);
  assert.equal(deleteItem(removed.data, added.item.id).ok, false);
});

test('categories list is used for items', () => {
  const { item } = addItem(createEmptyVault(NOW), { name: 'Bank', password: 'x9#Qm2$vL8@tR4!pW7&z', category: 'Finance' }, NOW);
  assert.ok(CATEGORIES.includes(item.category));
  assert.equal(item.category, 'Finance');
});

/* ------------------------------- notes -------------------------------- */

test('secure notes CRUD and validation', () => {
  let data = createEmptyVault(NOW);
  const blank = addNote(data, { title: '', content: '' }, NOW);
  assert.equal(blank.ok, false);
  assert.ok(blank.errors.title);
  assert.ok(blank.errors.content);

  const created = addNote(data, { title: 'Recovery', content: 'Code: 1234', category: 'Ideas' }, NOW);
  assert.equal(created.ok, true);
  assert.equal(created.note.category, 'Ideas');
  assert.ok(NOTE_CATEGORIES.includes(created.note.category));
  data = created.data;

  const later = new Date(NOW.getTime() + DAY);
  const updated = updateNote(data, created.note.id, { title: 'Recovery codes', content: 'Code: 5678', category: 'Work' }, later);
  assert.equal(updated.ok, true);
  assert.equal(updated.note.title, 'Recovery codes');
  assert.equal(updated.note.updatedAt, later.toISOString());
  data = updated.data;

  assert.equal(updateNote(data, 'nope', { title: 'X', content: 'Y' }).ok, false);
  assert.equal(deleteNote(data, 'nope').ok, false);
  const removed = deleteNote(data, created.note.id, later);
  assert.equal(removed.ok, true);
  assert.equal(removed.data.notes.length, 0);
});

/* --------------------------- search and filter ------------------------ */

test('search and filter items', () => {
  const data = seedVault();
  assert.equal(data.items.length, 4);
  assert.equal(searchItems(data.items, 'shop').length, 2);
  assert.equal(searchItems(data.items, 'SAFE').length, 1, 'notes text is searchable');
  assert.equal(searchItems(data.items, 'suman@example.com').length, 3);
  assert.equal(searchItems(data.items, '').length, 4);
  assert.equal(searchItems(data.items, 'no-match').length, 0);

  assert.equal(filterItems(data.items, { category: 'Shopping' }).length, 2);
  assert.equal(filterItems(data.items, { category: 'All' }).length, 4);
  assert.equal(filterItems(data.items, { favoritesOnly: true }).length, 1);
  assert.equal(filterItems(data.items, { query: 'shop', category: 'Shopping' }).length, 2);
  assert.equal(filterItems(data.items, { query: 'mail', category: 'Shopping' }).length, 0);
});

test('search and filter notes', () => {
  const data = seedVault();
  assert.equal(filterNotes(data.notes, { query: 'wifi' }).length, 0);
  assert.equal(filterNotes(data.notes, { query: 'wi-fi' }).length, 1);
  assert.equal(filterNotes(data.notes, { query: 'examplenet' }).length, 1);
  assert.equal(filterNotes(data.notes, { category: 'Personal' }).length, 1);
  assert.equal(filterNotes(data.notes, { category: 'Work' }).length, 0);
});

/* ------------------------- local security analysis -------------------- */

test('analyzeVault reports weak, reused, duplicate, outdated and missing info', () => {
  const data = seedVault();
  const report = analyzeVault(data, NOW);

  assert.equal(report.totalItems, 4);
  assert.equal(report.totalNotes, 1);
  assert.equal(report.favorites, 1);
  assert.equal(report.recentlyAdded, 1, 'items added in the last 7 days');

  assert.equal(report.weakCount, 1);
  assert.equal(report.weak[0].name, 'Weak Site');
  assert.equal(report.strongCount, 3);

  assert.equal(report.reusedCount, 2);
  assert.equal(report.reusedGroups.length, 1);
  assert.deepEqual(report.reusedGroups[0].map((entry) => entry.name).sort(), ['Shop One', 'Shop Two']);

  assert.equal(report.duplicates.length, 1);
  assert.equal(report.duplicates[0].length, 2);

  assert.equal(report.outdated.length, 1);
  assert.equal(report.outdated[0].name, 'Example Mail');
  assert.ok(report.outdated[0].days >= OUTDATED_DAYS);

  assert.equal(report.missing.length, 1);
  assert.equal(report.missing[0].name, 'Shop Two');
  assert.deepEqual(report.missing[0].fields, ['website']);

  assert.ok(report.healthScore !== null && report.healthScore >= 0 && report.healthScore <= 100);
  assert.ok(report.healthScore < 100);
  assert.ok(report.recommendations.length >= 4);

  const text = JSON.stringify(report);
  assert.ok(!text.includes('Shared-Pass-2026!'), 'report must not contain plaintext passwords');
  assert.ok(!text.includes('x9#Qm2$vL8@tR4!pW7&z'), 'report must not contain plaintext passwords');
});

test('analyzeVault gives an empty vault no score and a clean vault a high score', () => {
  const empty = analyzeVault(createEmptyVault(NOW), NOW);
  assert.equal(empty.healthScore, null);
  assert.equal(empty.grade, 'No data');
  assert.equal(empty.totalItems, 0);
  assert.equal(empty.recommendations.length, 0);

  const clean = addItem(createEmptyVault(NOW), {
    name: 'Bank',
    url: 'https://bank.example.com',
    username: 'suman',
    password: 'x9#Qm2$vL8@tR4!pW7&z',
  }, NOW);
  const report = analyzeVault(clean.data, NOW);
  assert.equal(report.healthScore, 100);
  assert.equal(report.grade, 'Excellent');
  assert.equal(report.recommendations.length, 1);
  assert.match(report.recommendations[0], /looks healthy/);
});

test('analyzeVault does not treat the same weak password on two accounts as duplicates only', () => {
  let data = createEmptyVault(NOW);
  ({ data } = addItem(data, { name: 'A', url: 'a.example.com', username: 'one', password: 'password' }, NOW));
  ({ data } = addItem(data, { name: 'B', url: 'b.example.com', username: 'two', password: 'password' }, NOW));
  const report = analyzeVault(data, NOW);
  assert.equal(report.weakCount, 2);
  assert.equal(report.reusedCount, 2);
  assert.equal(report.duplicates.length, 0, 'different usernames are not duplicate credentials');
  assert.equal(report.healthScore, 100 - 20 - 8);
});

/* ------------------------------ import/export ------------------------- */

test('backup keeps the vault encrypted and parses back', async () => {
  const secret = 'BackupSecret-123!';
  const data = { version: 1, items: [{ name: 'Mail', password: secret }], notes: [] };
  const { blob } = await createVaultBlob('backup-master-1', data, { iterations: TEST_ITERATIONS });

  const backup = createBackup(blob, NOW);
  assert.equal(backup.format, 'securevault-backup');
  assert.equal(backup.version, 1);
  assert.equal(backup.exportedAt, NOW.toISOString());

  const text = JSON.stringify(backup);
  assert.ok(!text.includes(secret), 'backup must not contain plaintext');
  assert.ok(!text.includes('backup-master-1'), 'backup must not contain the master password');

  const parsed = parseBackup(text);
  assert.deepEqual(parsed, blob);

  assert.deepEqual(parseBackup(JSON.stringify(blob)), blob, 'a raw vault blob is accepted too');
});

test('parseBackup rejects broken files with clear errors', () => {
  assert.throws(() => parseBackup(''), (error) => error instanceof VaultError && error.code === 'BAD_BACKUP');
  assert.throws(() => parseBackup('not json'), (error) => error instanceof VaultError && error.code === 'BAD_BACKUP');
  assert.throws(() => parseBackup('[]'), (error) => error instanceof VaultError && error.code === 'BAD_BACKUP');
  assert.throws(() => parseBackup('{"format":"other"}'), (error) => error instanceof VaultError && error.code === 'BAD_BACKUP');
  assert.throws(
    () => parseBackup(JSON.stringify({ format: 'securevault-backup', version: 1, vault: { format: 'securevault' } })),
    (error) => error instanceof VaultError && error.code === 'BAD_BACKUP',
  );
  assert.throws(
    () => parseBackup(JSON.stringify({ format: 'securevault-backup', version: 9, vault: {} })),
    (error) => error instanceof VaultError && error.code === 'BAD_BACKUP',
  );
});

/* ----------------------------- sanitizing ----------------------------- */

test('sanitizeVault cleans odd data and drops invalid entries', () => {
  const data = sanitizeVault({
    createdAt: 'not a date',
    items: [
      null,
      { name: '', password: 'x' },
      { name: 'Valid', password: 'secret', url: 'example.com', category: 'Nope', favorite: 'yes', extra: 'drop me' },
      { name: 'No id', password: 'x9#Qm2$vL8@tR4!pW7&z' },
    ],
    notes: [{ title: 'Note', content: 'Text', category: 'Bad' }, { title: '' }],
  });
  assert.equal(data.version, 1);
  assert.equal(data.items.length, 2);
  assert.equal(data.items[0].url, 'https://example.com/');
  assert.equal(data.items[0].category, 'Other');
  assert.equal(data.items[0].favorite, true);
  assert.ok(!('extra' in data.items[0]));
  assert.ok(data.items.every((item) => typeof item.id === 'string' && item.id.length > 0));
  assert.equal(data.notes.length, 1);
  assert.equal(data.notes[0].category, 'Other');
  assert.ok(Number.isFinite(Date.parse(data.createdAt)));

  const unsafeUrl = sanitizeVault({ items: [{ name: 'Odd link', password: 'x', url: 'javascript:alert(1)' }] });
  assert.equal(unsafeUrl.items[0].url, '', 'stored items must not keep unsafe links');

  const fromGarbage = sanitizeVault('nonsense');
  assert.deepEqual(fromGarbage.items, []);
  assert.deepEqual(fromGarbage.notes, []);
});

test('sanitizeSettings falls back to safe defaults', () => {
  assert.deepEqual(sanitizeSettings(null), { ...DEFAULT_SETTINGS });
  assert.deepEqual(sanitizeSettings({ theme: 'light', autoLockSeconds: 900, clipboardSeconds: 0 }), {
    theme: 'light',
    autoLockSeconds: 900,
    clipboardSeconds: 0,
    lastBackupAt: null,
  });
  assert.equal(sanitizeSettings({ theme: 'neon' }).theme, 'dark');
  assert.equal(sanitizeSettings({ autoLockSeconds: 7 }).autoLockSeconds, DEFAULT_SETTINGS.autoLockSeconds);
  assert.equal(sanitizeSettings({ clipboardSeconds: 99 }).clipboardSeconds, DEFAULT_SETTINGS.clipboardSeconds);
  assert.equal(DEFAULT_SETTINGS.autoLockSeconds, 300);
  assert.ok(AUTO_LOCK_OPTIONS.some((option) => option.seconds === 0));
  assert.equal(sanitizeSettings({ lastBackupAt: '2026-03-20T12:00:00.000Z' }).lastBackupAt, '2026-03-20T12:00:00.000Z');
  assert.equal(sanitizeSettings({ lastBackupAt: 'not a date' }).lastBackupAt, null);
  assert.equal(sanitizeSettings({ lastBackupAt: 12345 }).lastBackupAt, null);
});

test('backupStatus reminds when there is no backup or the last one is old', () => {
  const now = new Date('2026-03-31T12:00:00.000Z');
  assert.equal(BACKUP_REMINDER_DAYS, 30);
  // Never backed up, or unreadable date.
  assert.deepEqual(backupStatus(DEFAULT_SETTINGS, now), { due: true, never: true, days: null });
  assert.deepEqual(backupStatus({ lastBackupAt: 'bad' }, now), { due: true, never: true, days: null });
  assert.deepEqual(backupStatus(null, now), { due: true, never: true, days: null });
  // Recent backup: no reminder.
  assert.deepEqual(backupStatus({ lastBackupAt: '2026-03-20T12:00:00.000Z' }, now), { due: false, never: false, days: 11 });
  // Exactly 30 days old and older: reminder.
  assert.deepEqual(backupStatus({ lastBackupAt: '2026-03-01T11:00:00.000Z' }, now), { due: true, never: false, days: 30 });
  assert.deepEqual(backupStatus({ lastBackupAt: '2026-01-01T12:00:00.000Z' }, now), { due: true, never: false, days: 89 });
  // A future date (clock changed) does not break: show no reminder, zero days.
  assert.deepEqual(backupStatus({ lastBackupAt: '2026-04-05T12:00:00.000Z' }, now), { due: false, never: false, days: 0 });
});

/* --------------------------- master password -------------------------- */

test('changeMasterPassword re-encrypts with a new password, salt and nonce', async () => {
  const data = sanitizeVault(seedVault());
  const { blob } = await createVaultBlob('old-master-123', data, { iterations: TEST_ITERATIONS });

  await assert.rejects(
    () => changeMasterPassword(blob, 'wrong-master-123', 'new-master-456', { iterations: TEST_ITERATIONS }),
    (error) => error instanceof VaultError && error.code === 'WRONG_PASSWORD',
  );

  const changed = await changeMasterPassword(blob, 'old-master-123', 'new-master-456', { iterations: TEST_ITERATIONS });
  assert.equal(changed.blob.kdf.iterations, TEST_ITERATIONS);
  assert.notEqual(changed.blob.kdf.salt, blob.kdf.salt);
  assert.notEqual(changed.blob.cipher.iv, blob.cipher.iv);
  assert.equal(changed.key.extractable, false);
  assert.deepEqual(changed.data, data);

  const { unlockVaultBlob } = await import('../js/crypto.js');
  await assert.rejects(
    () => unlockVaultBlob('old-master-123', changed.blob),
    (error) => error instanceof VaultError && error.code === 'WRONG_PASSWORD',
  );
  const reopened = await unlockVaultBlob('new-master-456', changed.blob);
  assert.deepEqual(reopened.data, data);
});

/* ------------------------------ idle timer ---------------------------- */

test('idle timer fires after inactivity and reset restarts it', () => {
  let timeoutMs = 60000;
  let fired = 0;
  let pending = new Map();
  let nextId = 1;
  let cleared = 0;

  const timer = createIdleTimer({
    getTimeoutMs: () => timeoutMs,
    onTimeout: () => { fired += 1; },
    setTimeoutFn: (fn, ms) => { const id = nextId++; pending.set(id, { fn, ms }); return id; },
    clearTimeoutFn: (id) => { if (pending.delete(id)) cleared += 1; },
  });

  timer.reset();
  assert.equal(pending.size, 1);
  const [firstId, first] = [...pending.entries()][0];
  assert.equal(first.ms, 60000);
  pending.delete(firstId);
  first.fn();
  assert.equal(fired, 1);

  timer.reset();
  timer.reset();
  assert.equal(pending.size, 1);
  assert.equal(cleared, 1, 'the old timer is cleared on reset');
  timer.stop();
  assert.equal(pending.size, 0);

  timeoutMs = 0;
  timer.reset();
  assert.equal(pending.size, 0, '0 seconds means the timer is off');
  assert.equal(fired, 1);
});

test('storage keys are stable', () => {
  assert.equal(STORAGE_KEY, 'securevault.vault.v1');
});
