/**
 * SecureVault cryptography helpers.
 *
 * Everything here uses the Web Crypto API (window.crypto / Node's globalThis.crypto).
 * No custom encryption algorithms are implemented.
 *
 * Vault format (all binary values are Base64):
 * {
 *   "format": "securevault",
 *   "version": 1,
 *   "kdf":     { "name": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "..." },
 *   "cipher":  { "name": "AES-GCM", "keyBits": 256, "iv": "..." },
 *   "ciphertext": "...",
 *   "updatedAt": "ISO date"
 * }
 */

export const KDF_ITERATIONS = 600000;
export const MIN_ITERATIONS = 100000;
export const MAX_ITERATIONS = 5000000;
export const SALT_BYTES = 16;
export const IV_BYTES = 12;
export const KEY_BITS = 256;
export const VAULT_FORMAT = 'securevault';
export const VAULT_VERSION = 1;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export class VaultError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'VaultError';
    this.code = code;
  }
}

function webCrypto() {
  const api = globalThis.crypto;
  if (!api || !api.subtle || typeof api.getRandomValues !== 'function') {
    throw new VaultError('NO_CRYPTO', 'This browser does not support the Web Crypto API.');
  }
  return api;
}

/** Random bytes from the platform CSPRNG. */
export function randomBytes(length) {
  if (!Number.isInteger(length) || length < 1) throw new RangeError('length must be a positive integer');
  const out = new Uint8Array(length);
  webCrypto().getRandomValues(out);
  return out;
}

/** Unbiased random integer in [0, max) using rejection sampling. */
export function secureRandomInt(max) {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
    throw new RangeError('max must be an integer between 1 and 2^32');
  }
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  for (;;) {
    webCrypto().getRandomValues(buffer);
    if (buffer[0] < limit) return buffer[0] % max;
  }
}

export function bytesToBase64(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('bytesToBase64 expects a Uint8Array');
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(text) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new VaultError('BAD_FORMAT', 'The encrypted data is damaged.');
  }
  let binary;
  try {
    binary = atob(text);
  } catch {
    throw new VaultError('BAD_FORMAT', 'The encrypted data is damaged.');
  }
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

/**
 * Derive a non-extractable AES-256-GCM key from the master password with
 * PBKDF2-HMAC-SHA-256. The key is created with usages ["encrypt", "decrypt"]
 * and extractable = false, so the raw key cannot be read by JavaScript.
 */
export async function deriveKey(masterPassword, salt, iterations = KDF_ITERATIONS) {
  if (typeof masterPassword !== 'string' || masterPassword.length === 0) {
    throw new VaultError('BAD_PASSWORD', 'Enter your master password.');
  }
  if (!(salt instanceof Uint8Array) || salt.length < SALT_BYTES) {
    throw new VaultError('BAD_FORMAT', 'The vault salt is missing or too short.');
  }
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    throw new VaultError('BAD_FORMAT', 'The vault key-derivation settings are not valid.');
  }
  const api = webCrypto();
  const baseKey = await api.subtle.importKey(
    'raw',
    textEncoder.encode(masterPassword.normalize('NFKC')),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return api.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: KEY_BITS },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Encrypt a JSON-serialisable value with a fresh random 96-bit nonce. */
export async function encryptJson(key, value) {
  const api = webCrypto();
  const iv = randomBytes(IV_BYTES);
  const plaintext = textEncoder.encode(JSON.stringify(value));
  const ciphertext = await api.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return { iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(ciphertext)) };
}

/** Decrypt and parse JSON. Throws VaultError("WRONG_PASSWORD") when authentication fails. */
export async function decryptJson(key, ivBase64, ciphertextBase64) {
  const api = webCrypto();
  const iv = base64ToBytes(ivBase64);
  const ciphertext = base64ToBytes(ciphertextBase64);
  if (iv.length !== IV_BYTES) throw new VaultError('BAD_FORMAT', 'The encrypted data is damaged.');
  let plaintext;
  try {
    plaintext = await api.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  } catch {
    throw new VaultError('WRONG_PASSWORD', 'Wrong master password, or the vault data is damaged.');
  }
  try {
    return JSON.parse(textDecoder.decode(plaintext));
  } catch {
    throw new VaultError('BAD_FORMAT', 'The vault data is damaged.');
  }
}

/** Check that an object looks like a SecureVault blob before using it. */
export function validateBlob(blob) {
  if (!blob || typeof blob !== 'object' || Array.isArray(blob)) {
    throw new VaultError('BAD_FORMAT', 'This file is not a SecureVault vault or backup.');
  }
  if (blob.format !== VAULT_FORMAT) {
    throw new VaultError('BAD_FORMAT', 'This file is not a SecureVault vault or backup.');
  }
  if (blob.version !== VAULT_VERSION) {
    throw new VaultError('BAD_FORMAT', 'This vault was made with a different version of SecureVault.');
  }
  const { kdf, cipher } = blob;
  if (!kdf || typeof kdf !== 'object' || kdf.name !== 'PBKDF2' || kdf.hash !== 'SHA-256') {
    throw new VaultError('BAD_FORMAT', 'The vault key-derivation settings are not supported.');
  }
  if (!Number.isInteger(kdf.iterations) || kdf.iterations < MIN_ITERATIONS || kdf.iterations > MAX_ITERATIONS) {
    throw new VaultError('BAD_FORMAT', 'The vault key-derivation settings are not valid.');
  }
  const salt = base64ToBytes(kdf.salt);
  if (salt.length < SALT_BYTES) throw new VaultError('BAD_FORMAT', 'The vault salt is missing or too short.');
  if (!cipher || typeof cipher !== 'object' || cipher.name !== 'AES-GCM' || cipher.keyBits !== KEY_BITS) {
    throw new VaultError('BAD_FORMAT', 'The vault encryption settings are not supported.');
  }
  const iv = base64ToBytes(cipher.iv);
  if (iv.length !== IV_BYTES) throw new VaultError('BAD_FORMAT', 'The encrypted data is damaged.');
  const ciphertext = base64ToBytes(blob.ciphertext);
  if (ciphertext.length < 16) throw new VaultError('BAD_FORMAT', 'The encrypted data is damaged.');
  return true;
}

/**
 * Encrypt vault data with a new random salt and a new random nonce.
 * Returns the blob (safe to store or export) and the in-memory key.
 */
export async function createVaultBlob(masterPassword, data, options = {}) {
  const iterations = options.iterations ?? KDF_ITERATIONS;
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(masterPassword, salt, iterations);
  const { iv, ciphertext } = await encryptJson(key, data);
  const blob = {
    format: VAULT_FORMAT,
    version: VAULT_VERSION,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: bytesToBase64(salt) },
    cipher: { name: 'AES-GCM', keyBits: KEY_BITS, iv },
    ciphertext,
    updatedAt: new Date().toISOString(),
  };
  return { blob, key };
}

/** Derive the key with the stored salt and decrypt the vault. */
export async function unlockVaultBlob(masterPassword, blob) {
  validateBlob(blob);
  const salt = base64ToBytes(blob.kdf.salt);
  const key = await deriveKey(masterPassword, salt, blob.kdf.iterations);
  const data = await decryptJson(key, blob.cipher.iv, blob.ciphertext);
  return { data, key };
}

/* ------------------------------------------------------------------ */
/* Password strength (a local heuristic, not a cracking measurement)   */
/* ------------------------------------------------------------------ */

const COMMON_FRAGMENTS = [
  'password', 'passw0rd', 'qwerty', 'azerty', 'admin', 'welcome', 'letmein', 'iloveyou',
  'monkey', 'dragon', 'football', 'baseball', 'sunshine', 'princess', 'abc123', '123456',
  '654321', '111111', '000000', 'master', 'login', 'secret', 'google', 'facebook',
];

export const STRENGTH_LABELS = ['Weak', 'Fair', 'Strong', 'Very strong'];

/**
 * Estimate password strength from length and character variety.
 * This is a heuristic estimate shown to users. It is not a guarantee.
 * score: 0 = Weak, 1 = Fair, 2 = Strong, 3 = Very strong.
 */
export function analyzePassword(password) {
  const pw = typeof password === 'string' ? password : '';
  if (pw.length === 0) {
    return { bits: 0, score: 0, label: 'Weak', tone: 'weak', percent: 0, crackHint: '' };
  }
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9\s]/.test(pw)) pool += 33;
  if (/\s/.test(pw)) pool += 1;
  if (/[^\x00-\x7f]/.test(pw)) pool += 50;
  pool = Math.max(pool, 2);

  let bits = pw.length * Math.log2(pool);
  const lower = pw.toLowerCase();
  if (COMMON_FRAGMENTS.some((fragment) => lower.includes(fragment))) bits = Math.min(bits, 14);
  if (/(.)\1\1/.test(pw)) bits *= 0.7;
  if (/(012|123|234|345|456|567|678|789|890|abc|bcd|cde|def|efg|qwe|wer|ert|asd|sdf|zxc)/i.test(lower)) bits *= 0.7;
  if (pw.length <= 3) bits = Math.min(bits, 12);
  bits = Math.max(0, Math.round(bits));

  const score = bits >= 100 ? 3 : bits >= 70 ? 2 : bits >= 50 ? 1 : 0;
  return {
    bits,
    score,
    label: STRENGTH_LABELS[score],
    tone: score <= 1 ? 'weak' : 'strong',
    percent: Math.min(100, Math.round((bits / 128) * 100)),
  };
}

/* ------------------------------------------------------------------ */
/* Password generator                                                  */
/* ------------------------------------------------------------------ */

export const GENERATOR_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}:,.?/~',
};

const SIMILAR_PATTERN = /[il1Lo0O]/g;

export const GENERATOR_LIMITS = {
  minLength: 8,
  maxLength: 64,
  minCount: 1,
  maxCount: 10,
};

export const DEFAULT_GENERATOR_OPTIONS = Object.freeze({
  length: 20,
  lower: true,
  upper: true,
  numbers: true,
  symbols: true,
  excludeSimilar: false,
});

function buildPools(options) {
  const sets = [];
  for (const key of ['lower', 'upper', 'numbers', 'symbols']) {
    if (options[key] === false) continue;
    let chars = GENERATOR_SETS[key];
    if (options.excludeSimilar) chars = chars.replace(SIMILAR_PATTERN, '');
    if (chars.length > 0) sets.push(chars);
  }
  return sets;
}

/** Generate one password with the platform CSPRNG. */
export function generatePassword(options = {}) {
  const opts = { ...DEFAULT_GENERATOR_OPTIONS, ...options };
  const length = Number(opts.length);
  if (!Number.isInteger(length) || length < GENERATOR_LIMITS.minLength || length > GENERATOR_LIMITS.maxLength) {
    throw new VaultError(
      'BAD_OPTIONS',
      `Password length must be between ${GENERATOR_LIMITS.minLength} and ${GENERATOR_LIMITS.maxLength}.`,
    );
  }
  const pools = buildPools(opts);
  if (pools.length === 0) throw new VaultError('BAD_OPTIONS', 'Choose at least one character type.');
  if (length < pools.length) throw new VaultError('BAD_OPTIONS', 'Password length is too short for the selected character types.');

  const all = pools.join('');
  const chars = pools.map((pool) => pool[secureRandomInt(pool.length)]);
  while (chars.length < length) chars.push(all[secureRandomInt(all.length)]);

  // Fisher-Yates shuffle so the guaranteed characters are not always first.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function generatePasswords(options = {}, count = 1) {
  const total = Number(count);
  if (!Number.isInteger(total) || total < GENERATOR_LIMITS.minCount || total > GENERATOR_LIMITS.maxCount) {
    throw new VaultError(
      'BAD_OPTIONS',
      `Choose between ${GENERATOR_LIMITS.minCount} and ${GENERATOR_LIMITS.maxCount} passwords.`,
    );
  }
  const out = [];
  for (let i = 0; i < total; i += 1) out.push(generatePassword(options));
  return out;
}

/** Estimated entropy (bits) of passwords made with these options. */
export function generatorEntropyBits(options = {}) {
  const opts = { ...DEFAULT_GENERATOR_OPTIONS, ...options };
  const pools = buildPools(opts);
  const size = new Set(pools.join('')).size;
  const length = Number(opts.length);
  if (size === 0 || !Number.isFinite(length) || length <= 0) return 0;
  return Math.round(length * Math.log2(size));
}
