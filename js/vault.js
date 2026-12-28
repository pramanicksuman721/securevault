/**
 * SecureVault data layer: pure functions for vault items, secure notes,
 * local security analysis, encrypted backup files and settings.
 * No DOM access here, so everything can be unit tested in Node.
 */

import { KDF_ITERATIONS, VaultError, analyzePassword, createVaultBlob, unlockVaultBlob, validateBlob } from './crypto.js';

export const STORAGE_KEY = 'securevault.vault.v1';
export const SETTINGS_KEY = 'securevault.settings.v1';

export const CATEGORIES = ['Personal', 'Work', 'Finance', 'Shopping', 'Social', 'Other'];
export const NOTE_CATEGORIES = ['Personal', 'Work', 'Finance', 'Ideas', 'Other'];

export const OUTDATED_DAYS = 180;
export const RECENT_DAYS = 7;
export const BACKUP_REMINDER_DAYS = 30;

export const AUTO_LOCK_OPTIONS = [
  { label: '1 minute', seconds: 60 },
  { label: '5 minutes', seconds: 300 },
  { label: '15 minutes', seconds: 900 },
  { label: '30 minutes', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
  { label: 'Never', seconds: 0 },
];

export const CLIPBOARD_OPTIONS = [
  { label: '10 seconds', seconds: 10 },
  { label: '20 seconds', seconds: 20 },
  { label: '30 seconds', seconds: 30 },
  { label: 'Never clear', seconds: 0 },
];

export const DEFAULT_SETTINGS = Object.freeze({
  theme: 'dark',
  autoLockSeconds: 300,
  clipboardSeconds: 20,
  lastBackupAt: null,
});

export const MASTER_PASSWORD_MIN_LENGTH = 8;

/* ------------------------------- helpers ------------------------------- */

export function newId() {
  const api = globalThis.crypto;
  if (api && typeof api.randomUUID === 'function') return api.randomUUID();
  const bytes = new Uint8Array(16);
  if (api && typeof api.getRandomValues === 'function') api.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function timeOf(now) {
  if (now instanceof Date) return now.getTime();
  if (typeof now === 'number') return now;
  if (typeof now === 'string') {
    const parsed = Date.parse(now);
    if (Number.isFinite(parsed)) return parsed;
  }
  return Date.now();
}

function iso(now) {
  return new Date(timeOf(now)).toISOString();
}

function isoOr(value, fallback) {
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return fallback;
}

function trimText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function rawText(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function pickCategory(value, list) {
  return list.includes(value) ? value : 'Other';
}

/* ------------------------------- items -------------------------------- */

/**
 * Turn a user-entered website address into a safe http(s) URL.
 * Returns '' for an empty input, or null when the address is not valid.
 */
export function normalizeUrl(value) {
  const text = trimText(value, 2048);
  if (!text) return '';
  let candidate;
  if (/^[a-zA-Z0-9.-]+:\d+(\/.*)?$/.test(text)) {
    // host:port, for example localhost:3000
    candidate = `https://${text}`;
  } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(text)) {
    // An explicit scheme is only accepted for http and https.
    if (!/^https?:\/\//i.test(text)) return null;
    candidate = text;
  } else {
    candidate = `https://${text}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname || /\s/.test(url.hostname)) return null;
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Validate form input for a vault item. Returns { ok, errors, value }. */
export function validateItem(input) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const name = trimText(source.name, 200);
  const password = rawText(source.password, 600);
  const username = trimText(source.username, 300);
  const notes = rawText(source.notes, 3000);

  if (!name) errors.name = 'Enter a name.';
  else if (name.length > 120) errors.name = 'Use 120 characters or fewer.';
  if (!password) errors.password = 'Enter a password.';
  else if (password.length > 512) errors.password = 'Use 512 characters or fewer.';

  let url = '';
  const rawUrl = trimText(source.url, 3000);
  if (rawUrl) {
    if (rawUrl.length > 2048) errors.url = 'Use 2048 characters or fewer.';
    else {
      url = normalizeUrl(rawUrl);
      if (url === null) errors.url = 'Enter a valid website address, for example example.com.';
      if (url && url.length > 2048) errors.url = 'Use 2048 characters or fewer.';
      url = url || '';
    }
  }
  if (username.length > 256) errors.username = 'Use 256 characters or fewer.';
  if (notes.length > 2000) errors.notes = 'Use 2000 characters or fewer.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      url,
      username,
      password,
      category: pickCategory(source.category, CATEGORIES),
      notes,
      favorite: Boolean(source.favorite),
    },
  };
}

function normalizeStoredItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = trimText(raw.name, 120);
  const password = rawText(raw.password, 512);
  if (!name || !password) return null;
  const t = iso(Date.now());
  const createdAt = isoOr(raw.createdAt, t);
  const updatedAt = isoOr(raw.updatedAt, createdAt);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : newId(),
    name,
    url: normalizeUrl(raw.url) || '',
    username: trimText(raw.username, 256),
    password,
    category: pickCategory(raw.category, CATEGORIES),
    notes: rawText(raw.notes, 2000),
    favorite: Boolean(raw.favorite),
    createdAt,
    updatedAt,
    passwordChangedAt: isoOr(raw.passwordChangedAt, updatedAt),
  };
}

/** Add one item. Returns { ok, data, item } or { ok: false, errors }. */
export function addItem(data, input, now = new Date()) {
  const checked = validateItem(input);
  if (!checked.ok) return { ok: false, errors: checked.errors };
  const t = iso(now);
  const item = {
    id: newId(),
    ...checked.value,
    createdAt: t,
    updatedAt: t,
    passwordChangedAt: t,
  };
  return { ok: true, data: { ...data, items: [...data.items, item], updatedAt: t }, item };
}

/** Update one item. Moves passwordChangedAt only when the password changed. */
export function updateItem(data, id, input, now = new Date()) {
  const existing = data.items.find((item) => item.id === id);
  if (!existing) return { ok: false, errors: { form: 'This password no longer exists.' } };
  const checked = validateItem(input);
  if (!checked.ok) return { ok: false, errors: checked.errors };
  const t = iso(now);
  const passwordChanged = checked.value.password !== existing.password;
  const item = {
    ...existing,
    ...checked.value,
    updatedAt: t,
    passwordChangedAt: passwordChanged ? t : existing.passwordChangedAt || existing.updatedAt || existing.createdAt,
  };
  return {
    ok: true,
    data: { ...data, items: data.items.map((entry) => (entry.id === id ? item : entry)), updatedAt: t },
    item,
  };
}

export function deleteItem(data, id, now = new Date()) {
  if (!data.items.some((item) => item.id === id)) return { ok: false, errors: { form: 'This password no longer exists.' } };
  const t = iso(now);
  return { ok: true, data: { ...data, items: data.items.filter((item) => item.id !== id), updatedAt: t } };
}

export function toggleFavorite(data, id, now = new Date()) {
  const existing = data.items.find((item) => item.id === id);
  if (!existing) return { ok: false, errors: { form: 'This password no longer exists.' } };
  const t = iso(now);
  const item = { ...existing, favorite: !existing.favorite, updatedAt: t };
  return {
    ok: true,
    data: { ...data, items: data.items.map((entry) => (entry.id === id ? item : entry)), updatedAt: t },
    item,
  };
}

/* ------------------------------- notes -------------------------------- */

export function validateNote(input) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const title = trimText(source.title, 200);
  const content = rawText(source.content, 12000);
  const category = pickCategory(source.category, NOTE_CATEGORIES);
  if (!title) errors.title = 'Enter a title for this note.';
  else if (title.length > 120) errors.title = 'Use 120 characters or fewer.';
  if (!content.trim()) errors.content = 'Write the note content.';
  else if (content.length > 10000) errors.content = 'Use 10000 characters or fewer.';
  return { ok: Object.keys(errors).length === 0, errors, value: { title, content, category } };
}

function normalizeStoredNote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = trimText(raw.title, 120);
  if (!title) return null;
  const t = iso(Date.now());
  const createdAt = isoOr(raw.createdAt, t);
  const updatedAt = isoOr(raw.updatedAt, createdAt);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : newId(),
    title,
    content: rawText(raw.content, 10000),
    category: pickCategory(raw.category, NOTE_CATEGORIES),
    createdAt,
    updatedAt,
  };
}

export function addNote(data, input, now = new Date()) {
  const checked = validateNote(input);
  if (!checked.ok) return { ok: false, errors: checked.errors };
  const t = iso(now);
  const note = { id: newId(), ...checked.value, createdAt: t, updatedAt: t };
  return { ok: true, data: { ...data, notes: [...data.notes, note], updatedAt: t }, note };
}

export function updateNote(data, id, input, now = new Date()) {
  const existing = data.notes.find((note) => note.id === id);
  if (!existing) return { ok: false, errors: { form: 'This note no longer exists.' } };
  const checked = validateNote(input);
  if (!checked.ok) return { ok: false, errors: checked.errors };
  const t = iso(now);
  const note = { ...existing, ...checked.value, updatedAt: t };
  return {
    ok: true,
    data: { ...data, notes: data.notes.map((entry) => (entry.id === id ? note : entry)), updatedAt: t },
    note,
  };
}

export function deleteNote(data, id, now = new Date()) {
  if (!data.notes.some((note) => note.id === id)) return { ok: false, errors: { form: 'This note no longer exists.' } };
  const t = iso(now);
  return { ok: true, data: { ...data, notes: data.notes.filter((note) => note.id !== id), updatedAt: t } };
}

/* --------------------------- search and filter ------------------------ */

export function searchItems(items, query) {
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!needle) return items.slice();
  return items.filter((item) =>
    [item.name, item.url, item.username, item.category, item.notes]
      .some((field) => typeof field === 'string' && field.toLowerCase().includes(needle)),
  );
}

export function filterItems(items, { query = '', category = '', favoritesOnly = false } = {}) {
  let out = searchItems(items, query);
  if (category && category !== 'All') out = out.filter((item) => item.category === category);
  if (favoritesOnly) out = out.filter((item) => item.favorite);
  return out;
}

export function searchNotes(notes, query) {
  const needle = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!needle) return notes.slice();
  return notes.filter((note) =>
    [note.title, note.content, note.category]
      .some((field) => typeof field === 'string' && field.toLowerCase().includes(needle)),
  );
}

export function filterNotes(notes, { query = '', category = '' } = {}) {
  let out = searchNotes(notes, query);
  if (category && category !== 'All') out = out.filter((note) => note.category === category);
  return out;
}

/* ------------------------- local security analysis -------------------- */

/**
 * Analyse the vault locally. Passwords never leave this function and are
 * not copied into the returned report (only ids, names and counts).
 */
export function analyzeVault(data, now = new Date()) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const notes = Array.isArray(data?.notes) ? data.notes : [];
  const nowMs = timeOf(now);
  const dayMs = 24 * 60 * 60 * 1000;

  const weak = [];
  const passwordGroups = new Map();
  const credentialGroups = new Map();
  const outdated = [];
  const missing = [];
  let favorites = 0;
  let strongCount = 0;
  let recentlyAdded = 0;

  for (const item of items) {
    if (item.favorite) favorites += 1;
    const addedAge = nowMs - Date.parse(item.createdAt);
    if (Number.isFinite(addedAge) && addedAge >= 0 && addedAge <= RECENT_DAYS * dayMs) recentlyAdded += 1;

    const strength = analyzePassword(item.password);
    if (strength.score <= 1) {
      weak.push({ id: item.id, name: item.name, bits: strength.bits, score: strength.score, label: strength.label });
    } else {
      strongCount += 1;
    }

    if (!passwordGroups.has(item.password)) passwordGroups.set(item.password, []);
    passwordGroups.get(item.password).push({ id: item.id, name: item.name });

    const credentialKey = `${item.username.trim().toLowerCase()}\u0000${item.password}`;
    if (!credentialGroups.has(credentialKey)) credentialGroups.set(credentialKey, []);
    credentialGroups.get(credentialKey).push({ id: item.id, name: item.name });

    const changedAt = Date.parse(item.passwordChangedAt || item.updatedAt || item.createdAt);
    const ageDays = Number.isFinite(changedAt) ? Math.max(0, Math.floor((nowMs - changedAt) / dayMs)) : 0;
    if (ageDays >= OUTDATED_DAYS) outdated.push({ id: item.id, name: item.name, days: ageDays });

    const fields = [];
    if (!item.url) fields.push('website');
    if (!item.username) fields.push('username');
    if (fields.length > 0) missing.push({ id: item.id, name: item.name, fields });
  }

  const reusedGroups = [...passwordGroups.values()].filter((group) => group.length > 1);
  const reusedIds = new Set(reusedGroups.flatMap((group) => group.map((entry) => entry.id)));
  const duplicates = [...credentialGroups.values()].filter((group) => group.length > 1);

  let healthScore = null;
  let grade = 'No data';
  const recommendations = [];

  if (items.length > 0) {
    const reusedExtras = [...reusedIds].length - reusedGroups.length;
    const penalty =
      Math.min(50, weak.length * 10) +
      Math.min(32, reusedExtras * 8) +
      Math.min(24, outdated.length * 6) +
      Math.min(12, duplicates.length * 4) +
      Math.min(12, missing.length * 3);
    healthScore = Math.max(0, 100 - penalty);
    grade = healthScore >= 90 ? 'Excellent' : healthScore >= 75 ? 'Good' : healthScore >= 50 ? 'Needs work' : 'At risk';

    if (weak.length > 0) {
      recommendations.push(
        `Make ${weak.length} weak ${weak.length === 1 ? 'password' : 'passwords'} stronger. Use 16 characters or more with letters, numbers and symbols.`,
      );
    }
    if (reusedGroups.length > 0) {
      recommendations.push(
        `Use a different password for each account. ${reusedGroups.length} ${reusedGroups.length === 1 ? 'password is' : 'passwords are'} shared between accounts.`,
      );
    }
    if (outdated.length > 0) {
      recommendations.push(
        `Update ${outdated.length} ${outdated.length === 1 ? 'password' : 'passwords'} that ${outdated.length === 1 ? 'is' : 'are'} older than ${OUTDATED_DAYS} days.`,
      );
    }
    if (duplicates.length > 0) {
      recommendations.push(
        `Remove or merge ${duplicates.length} duplicate ${duplicates.length === 1 ? 'password' : 'passwords'} that ${duplicates.length === 1 ? 'uses' : 'use'} the same username and password.`,
      );
    }
    if (missing.length > 0) {
      recommendations.push(
        `Add the missing website or username for ${missing.length} ${missing.length === 1 ? 'password' : 'passwords'}.`,
      );
    }
    if (recommendations.length === 0) {
      recommendations.push('Your vault looks healthy. Keep using unique passwords for every account.');
    }
  }

  return {
    totalItems: items.length,
    totalNotes: notes.length,
    favorites,
    recentlyAdded,
    strongCount,
    weakCount: weak.length,
    weak,
    reusedCount: reusedIds.size,
    reusedGroups,
    outdated,
    duplicates,
    missing,
    healthScore,
    grade,
    recommendations,
  };
}

/* ------------------------------ import/export ------------------------- */

/** Wrap the encrypted vault blob in a backup file object. Still encrypted. */
export function createBackup(blob, now = new Date()) {
  validateBlob(blob);
  return {
    format: 'securevault-backup',
    version: 1,
    app: 'SecureVault',
    exportedAt: iso(now),
    vault: blob,
  };
}

/** Parse backup file text and return the encrypted vault blob. Throws VaultError. */
export function parseBackup(text) {
  if (typeof text !== 'string' || text.trim().length === 0) {
    throw new VaultError('BAD_BACKUP', 'This backup file is empty.');
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new VaultError('BAD_BACKUP', 'This file is damaged or is not a SecureVault backup.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new VaultError('BAD_BACKUP', 'This file is not a SecureVault backup.');
  }
  if (parsed.format === 'securevault') {
    validateBlob(parsed);
    return parsed;
  }
  if (parsed.format !== 'securevault-backup') {
    throw new VaultError('BAD_BACKUP', 'This file is not a SecureVault backup.');
  }
  if (parsed.version !== 1) {
    throw new VaultError('BAD_BACKUP', 'This backup was made with a different version of SecureVault.');
  }
  try {
    validateBlob(parsed.vault);
  } catch {
    throw new VaultError('BAD_BACKUP', 'This backup file is damaged. Your vault was not changed.');
  }
  return parsed.vault;
}

/** Validate decrypted (or freshly created) vault data and clean it. */
export function sanitizeVault(raw) {
  const t = iso(Date.now());
  if (!raw || typeof raw !== 'object') {
    return { version: 1, createdAt: t, updatedAt: t, items: [], notes: [] };
  }
  const seenIds = new Set();
  const items = [];
  for (const entry of Array.isArray(raw.items) ? raw.items : []) {
    const item = normalizeStoredItem(entry);
    if (!item) continue;
    if (seenIds.has(item.id)) item.id = newId();
    seenIds.add(item.id);
    items.push(item);
  }
  const noteIds = new Set();
  const notes = [];
  for (const entry of Array.isArray(raw.notes) ? raw.notes : []) {
    const note = normalizeStoredNote(entry);
    if (!note) continue;
    if (noteIds.has(note.id)) note.id = newId();
    noteIds.add(note.id);
    notes.push(note);
  }
  return {
    version: 1,
    createdAt: isoOr(raw.createdAt, t),
    updatedAt: isoOr(raw.updatedAt, t),
    items,
    notes,
  };
}

export function createEmptyVault(now = new Date()) {
  const t = iso(now);
  return { version: 1, createdAt: t, updatedAt: t, items: [], notes: [] };
}

/* -------------------------- master password --------------------------- */

/**
 * Verify the old master password, then re-encrypt the vault with the new
 * password, a new salt and a new nonce. The old blob is not modified.
 */
export async function changeMasterPassword(blob, oldPassword, newPassword, options = {}) {
  const { data } = await unlockVaultBlob(oldPassword, blob);
  const iterations = options.iterations ?? KDF_ITERATIONS;
  const { blob: newBlob, key } = await createVaultBlob(newPassword, sanitizeVault(data), { iterations });
  return { blob: newBlob, key, data: sanitizeVault(data) };
}

/* ------------------------------- settings ----------------------------- */

export function sanitizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const theme = source.theme === 'light' ? 'light' : 'dark';
  const autoLockSeconds = AUTO_LOCK_OPTIONS.some((option) => option.seconds === source.autoLockSeconds)
    ? source.autoLockSeconds
    : DEFAULT_SETTINGS.autoLockSeconds;
  const clipboardSeconds = CLIPBOARD_OPTIONS.some((option) => option.seconds === source.clipboardSeconds)
    ? source.clipboardSeconds
    : DEFAULT_SETTINGS.clipboardSeconds;
  const lastBackupAt = isoOr(source.lastBackupAt, null);
  return { theme, autoLockSeconds, clipboardSeconds, lastBackupAt };
}

/**
 * Tells the dashboard whether to show the backup reminder.
 * due is true when no backup was saved yet, or when the last one is
 * BACKUP_REMINDER_DAYS days old or more.
 */
export function backupStatus(settings, now = new Date()) {
  const source = settings && typeof settings === 'object' ? settings : {};
  const last = typeof source.lastBackupAt === 'string' ? Date.parse(source.lastBackupAt) : NaN;
  if (!Number.isFinite(last)) return { due: true, never: true, days: null };
  const days = Math.max(0, Math.floor((timeOf(now) - last) / 86400000));
  return { due: days >= BACKUP_REMINDER_DAYS, never: false, days };
}

/* ------------------------------- idle timer --------------------------- */

/**
 * Small auto-lock timer. Every call to reset() restarts the countdown.
 * Used with real timers in the app and fake timers in tests.
 */
export function createIdleTimer({
  getTimeoutMs,
  onTimeout,
  setTimeoutFn = (fn, ms) => setTimeout(fn, ms),
  clearTimeoutFn = (handle) => clearTimeout(handle),
}) {
  let handle = null;

  function clear() {
    if (handle !== null) {
      clearTimeoutFn(handle);
      handle = null;
    }
  }

  function reset() {
    clear();
    const ms = Number(getTimeoutMs());
    if (Number.isFinite(ms) && ms > 0) {
      handle = setTimeoutFn(() => {
        handle = null;
        onTimeout();
      }, ms);
    }
  }

  function stop() {
    clear();
  }

  return { reset, stop };
}
