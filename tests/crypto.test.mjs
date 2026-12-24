import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_GENERATOR_OPTIONS,
  GENERATOR_LIMITS,
  IV_BYTES,
  KDF_ITERATIONS,
  SALT_BYTES,
  VaultError,
  analyzePassword,
  base64ToBytes,
  bytesToBase64,
  createVaultBlob,
  decryptJson,
  deriveKey,
  encryptJson,
  generatePassword,
  generatePasswords,
  generatorEntropyBits,
  randomBytes,
  secureRandomInt,
  unlockVaultBlob,
  validateBlob,
} from '../js/crypto.js';

// A valid iteration count that still keeps the test suite fast enough.
const TEST_ITERATIONS = 100000;

test('base64 helpers round-trip random bytes', () => {
  const bytes = randomBytes(48);
  const back = base64ToBytes(bytesToBase64(bytes));
  assert.deepEqual(Array.from(back), Array.from(bytes));
  assert.throws(() => base64ToBytes('not base64 !!!'), (error) => error instanceof VaultError);
  assert.throws(() => base64ToBytes(''), (error) => error instanceof VaultError);
});

test('randomBytes returns the requested length and differs each call', () => {
  const a = randomBytes(32);
  const b = randomBytes(32);
  assert.equal(a.length, 32);
  assert.notDeepEqual(Array.from(a), Array.from(b));
});

test('secureRandomInt stays in range', () => {
  for (let i = 0; i < 200; i += 1) {
    const value = secureRandomInt(10);
    assert.ok(Number.isInteger(value) && value >= 0 && value < 10);
  }
  assert.throws(() => secureRandomInt(0), RangeError);
  assert.throws(() => secureRandomInt(1.5), RangeError);
});

test('derived key is non-extractable AES-256-GCM', async () => {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey('correct horse battery staple', salt, TEST_ITERATIONS);
  assert.equal(key.extractable, false);
  assert.equal(key.algorithm.name, 'AES-GCM');
  assert.equal(key.algorithm.length, 256);
  assert.deepEqual(key.usages.sort(), ['decrypt', 'encrypt']);
  await assert.rejects(() => crypto.subtle.exportKey('raw', key));
});

test('encryptJson and decryptJson round-trip and reject tampering', async () => {
  const key = await deriveKey('master-pass-123', randomBytes(SALT_BYTES), TEST_ITERATIONS);
  const data = { items: [{ name: 'Example', password: 'p@ss' }] };
  const { iv, ciphertext } = await encryptJson(key, data);
  assert.equal(base64ToBytes(iv).length, IV_BYTES);
  assert.ok(!ciphertext.includes('Example'), 'ciphertext must not contain plaintext');
  assert.deepEqual(await decryptJson(key, iv, ciphertext), data);

  const bytes = base64ToBytes(ciphertext);
  bytes[0] ^= 0xff;
  await assert.rejects(
    () => decryptJson(key, iv, bytesToBase64(bytes)),
    (error) => error instanceof VaultError && error.code === 'WRONG_PASSWORD',
  );

  const second = await encryptJson(key, data);
  assert.notEqual(second.iv, iv, 'every encryption must use a new nonce');
  assert.notEqual(second.ciphertext, ciphertext);
});

test('createVaultBlob stores only encrypted data with a unique salt and nonce', async () => {
  const secret = 'SuperSecret-Value-123!';
  const data = { version: 1, items: [{ name: 'Mail', password: secret }], notes: [] };
  const { blob, key } = await createVaultBlob('master-password-1', data, { iterations: TEST_ITERATIONS });

  const text = JSON.stringify(blob);
  assert.ok(!text.includes(secret), 'blob must not contain plaintext passwords');
  assert.ok(!text.includes('master-password-1'), 'blob must not contain the master password');
  assert.ok(!('key' in blob), 'blob must not contain the key');

  assert.equal(blob.format, 'securevault');
  assert.equal(blob.version, 1);
  assert.equal(blob.kdf.name, 'PBKDF2');
  assert.equal(blob.kdf.hash, 'SHA-256');
  assert.equal(blob.kdf.iterations, TEST_ITERATIONS);
  assert.equal(base64ToBytes(blob.kdf.salt).length, SALT_BYTES);
  assert.equal(blob.cipher.name, 'AES-GCM');
  assert.equal(blob.cipher.keyBits, 256);
  assert.equal(base64ToBytes(blob.cipher.iv).length, IV_BYTES);
  assert.equal(key.extractable, false);

  const unlocked = await unlockVaultBlob('master-password-1', blob);
  assert.deepEqual(unlocked.data, data);

  const again = await createVaultBlob('master-password-1', data, { iterations: TEST_ITERATIONS });
  assert.notEqual(again.blob.kdf.salt, blob.kdf.salt, 'each vault must get a new salt');
  assert.notEqual(again.blob.cipher.iv, blob.cipher.iv, 'each encryption must get a new nonce');
  assert.notEqual(again.blob.ciphertext, blob.ciphertext);
});

test('default KDF iteration count is 600000', async () => {
  const { blob } = await createVaultBlob('strong master password', { version: 1, items: [], notes: [] });
  assert.equal(KDF_ITERATIONS, 600000);
  assert.equal(blob.kdf.iterations, 600000);
  const { data } = await unlockVaultBlob('strong master password', blob);
  assert.deepEqual(data, { version: 1, items: [], notes: [] });
});

test('unlock fails with a wrong master password', async () => {
  const { blob } = await createVaultBlob('right-password', { version: 1, items: [], notes: [] }, { iterations: TEST_ITERATIONS });
  await assert.rejects(
    () => unlockVaultBlob('wrong-password', blob),
    (error) => error instanceof VaultError && error.code === 'WRONG_PASSWORD',
  );
  await assert.rejects(
    () => unlockVaultBlob('', blob),
    (error) => error instanceof VaultError && error.code === 'BAD_PASSWORD',
  );
});

test('unlock fails when the encrypted data is changed', async () => {
  const { blob } = await createVaultBlob('right-password', { version: 1, items: [], notes: [] }, { iterations: TEST_ITERATIONS });
  const bytes = base64ToBytes(blob.ciphertext);
  bytes[bytes.length - 1] ^= 0x01;
  const damaged = { ...blob, ciphertext: bytesToBase64(bytes) };
  await assert.rejects(
    () => unlockVaultBlob('right-password', damaged),
    (error) => error instanceof VaultError && error.code === 'WRONG_PASSWORD',
  );
});

test('validateBlob rejects invalid and damaged structures', () => {
  assert.throws(() => validateBlob(null), VaultError);
  assert.throws(() => validateBlob([]), VaultError);
  assert.throws(() => validateBlob({ format: 'other' }), VaultError);
  assert.throws(() => validateBlob({ format: 'securevault', version: 2 }), VaultError);

  const good = {
    format: 'securevault',
    version: 1,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: TEST_ITERATIONS, salt: bytesToBase64(randomBytes(SALT_BYTES)) },
    cipher: { name: 'AES-GCM', keyBits: 256, iv: bytesToBase64(randomBytes(IV_BYTES)) },
    ciphertext: bytesToBase64(randomBytes(40)),
  };
  assert.equal(validateBlob(good), true);

  assert.throws(() => validateBlob({ ...good, kdf: { ...good.kdf, iterations: 10 } }), VaultError);
  assert.throws(() => validateBlob({ ...good, kdf: { ...good.kdf, salt: bytesToBase64(randomBytes(4)) } }), VaultError);
  assert.throws(() => validateBlob({ ...good, cipher: { ...good.cipher, iv: bytesToBase64(randomBytes(4)) } }), VaultError);
  assert.throws(() => validateBlob({ ...good, ciphertext: bytesToBase64(randomBytes(4)) }), VaultError);
  assert.throws(() => validateBlob({ ...good, cipher: { ...good.cipher, keyBits: 128 } }), VaultError);
});

test('analyzePassword classifies weak and strong passwords', () => {
  assert.equal(analyzePassword('').score, 0);
  assert.equal(analyzePassword('').label, 'Weak');
  assert.equal(analyzePassword('password').score, 0);
  assert.equal(analyzePassword('123456').score, 0);
  assert.equal(analyzePassword('aaaaaaaaaaaa').score, 0);
  assert.ok(analyzePassword('Correct-Horse-Battery-9!').score >= 2);
  assert.ok(analyzePassword('Correct-Horse-Battery-9!').bits > analyzePassword('abcdefgh').bits);
  assert.ok(analyzePassword('x9#Qm2$vL8@tR4!pW7&z').score >= 2);
  for (const sample of ['abc', 'Tr0ub4dor&3', 'Hello-World-2026!', '']) {
    const result = analyzePassword(sample);
    assert.ok(result.score >= 0 && result.score <= 3);
    assert.ok(result.percent >= 0 && result.percent <= 100);
    assert.ok(['Weak', 'Fair', 'Strong', 'Very strong'].includes(result.label));
  }
});

test('generatePassword respects length, character sets and required classes', () => {
  const pw = generatePassword();
  assert.equal(pw.length, DEFAULT_GENERATOR_OPTIONS.length);
  assert.match(pw, /[a-z]/);
  assert.match(pw, /[A-Z]/);
  assert.match(pw, /[0-9]/);
  assert.match(pw, /[^a-zA-Z0-9]/);

  const digitsOnly = generatePassword({ length: 16, lower: false, upper: false, numbers: true, symbols: false });
  assert.equal(digitsOnly.length, 16);
  assert.match(digitsOnly, /^[0-9]+$/);

  const lettersOnly = generatePassword({ length: 24, lower: true, upper: false, numbers: false, symbols: false });
  assert.match(lettersOnly, /^[a-z]+$/);

  for (let i = 0; i < 30; i += 1) {
    const value = generatePassword({ length: 12, lower: true, upper: true, numbers: true, symbols: true });
    assert.equal(value.length, 12);
    assert.match(value, /[a-z]/);
    assert.match(value, /[A-Z]/);
    assert.match(value, /[0-9]/);
    assert.match(value, /[^a-zA-Z0-9]/);
  }
});

test('generatePassword can exclude similar characters', () => {
  for (let i = 0; i < 40; i += 1) {
    const value = generatePassword({ length: 32, excludeSimilar: true });
    assert.ok(!/[il1Lo0O]/.test(value), `found a similar character in ${value}`);
  }
});

test('generatePassword makes different passwords each time', () => {
  const set = new Set(generatePasswords({ length: 24 }, 10));
  assert.equal(set.size, 10);
});

test('generator rejects bad options', () => {
  assert.throws(() => generatePassword({ length: GENERATOR_LIMITS.minLength - 1 }), VaultError);
  assert.throws(() => generatePassword({ length: GENERATOR_LIMITS.maxLength + 1 }), VaultError);
  assert.throws(() => generatePassword({ length: 10.5 }), VaultError);
  assert.throws(() => generatePassword({ length: 12, lower: false, upper: false, numbers: false, symbols: false }), VaultError);
  assert.throws(() => generatePasswords({ length: 16 }, 0), VaultError);
  assert.throws(() => generatePasswords({ length: 16 }, 11), VaultError);
});

test('generatorEntropyBits grows with length and character sets', () => {
  const strong = generatorEntropyBits({ length: 20 });
  const weak = generatorEntropyBits({ length: 8, upper: false, numbers: false, symbols: false });
  assert.ok(strong > weak);
  assert.ok(strong > 120);
  assert.equal(generatorEntropyBits({ lower: false, upper: false, numbers: false, symbols: false }), 0);
});
