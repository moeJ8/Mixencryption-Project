import { PBKDF2_ITERATIONS } from './constants';
import { utf8ToBytes } from './encoding';
import { createChaCha20Poly1305Key, isChaCha20Poly1305Supported } from './labPrimitives';

const RSA_OAEP_PARAMS = {
  name: 'RSA-OAEP',
  modulusLength: 2048,
  publicExponent: new Uint8Array([0x01, 0x00, 0x01]),
  hash: 'SHA-256',
};

const AES_GCM_IV_BYTES = 12;
const AES_CBC_IV_BYTES = 16;
const AES_CTR_IV_BYTES = 16;
const AES_KEY_BITS = [128, 192, 256];

let liveDefinitionsCache = null;

async function probeAesMode(mode, keyBits) {
  try {
    const key = await crypto.subtle.generateKey({ name: mode, length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const ivLength = mode === 'AES-GCM' ? AES_GCM_IV_BYTES : AES_CBC_IV_BYTES;
    const iv = crypto.getRandomValues(new Uint8Array(ivLength));
    const payload = new Uint8Array(16);
    const encrypted = await crypto.subtle.encrypt({ name: mode, iv }, key, payload);
    await crypto.subtle.decrypt({ name: mode, iv }, key, encrypted);
    return true;
  } catch {
    return false;
  }
}

async function probeAesCtr(keyBits) {
  try {
    const key = await crypto.subtle.generateKey({ name: 'AES-CTR', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_CTR_IV_BYTES));
    const payload = new Uint8Array(16);
    const params = { name: 'AES-CTR', counter: iv, length: 128 };
    const encrypted = await crypto.subtle.encrypt(params, key, payload);
    await crypto.subtle.decrypt(params, key, encrypted);
    return true;
  } catch {
    return false;
  }
}

function makeAesGcmBench(keyBits) {
  return async function benchAesGcm(data) {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_BYTES));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
  };
}

function makeAesGcmDetail(keyBits) {
  return async function aesGcmDetail(plaintext) {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_BYTES));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
    return { iv, ciphertext: new Uint8Array(encrypted), aead: true };
  };
}

function makeAesCbcBench(keyBits) {
  return async function benchAesCbc(data) {
    const key = await crypto.subtle.generateKey({ name: 'AES-CBC', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_CBC_IV_BYTES));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, data);
    await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, encrypted);
  };
}

function makeAesCbcDetail(keyBits) {
  return async function aesCbcDetail(plaintext) {
    const key = await crypto.subtle.generateKey({ name: 'AES-CBC', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_CBC_IV_BYTES));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, plaintext);
    await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, encrypted);
    return { iv, ciphertext: new Uint8Array(encrypted), aead: false };
  };
}

function makeAesCtrBench(keyBits) {
  return async function benchAesCtr(data) {
    const key = await crypto.subtle.generateKey({ name: 'AES-CTR', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_CTR_IV_BYTES));
    const params = { name: 'AES-CTR', counter: iv, length: 128 };
    const encrypted = await crypto.subtle.encrypt(params, key, data);
    await crypto.subtle.decrypt(params, key, encrypted);
  };
}

function makeAesCtrDetail(keyBits) {
  return async function aesCtrDetail(plaintext) {
    const key = await crypto.subtle.generateKey({ name: 'AES-CTR', length: keyBits }, false, [
      'encrypt',
      'decrypt',
    ]);
    const iv = crypto.getRandomValues(new Uint8Array(AES_CTR_IV_BYTES));
    const params = { name: 'AES-CTR', counter: iv, length: 128 };
    const encrypted = await crypto.subtle.encrypt(params, key, plaintext);
    await crypto.subtle.decrypt(params, key, encrypted);
    return { iv, ciphertext: new Uint8Array(encrypted), aead: false };
  };
}

const PBKDF2_LAB_PASSWORD = 'mixencryption-lab-benchmark';

async function probeRsaOaepWrap() {
  try {
    const pair = await crypto.subtle.generateKey(RSA_OAEP_PARAMS, false, ['encrypt', 'decrypt']);
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pair.publicKey, raw);
    const unwrapped = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, pair.privateKey, wrapped);
    return unwrapped.byteLength === 32;
  } catch {
    return false;
  }
}

function makeRsaOaepWrapBench() {
  /** @type {Promise<CryptoKeyPair> | null} */
  let pairPromise = null;
  return async function benchRsaWrap() {
    if (!pairPromise) {
      pairPromise = crypto.subtle.generateKey(RSA_OAEP_PARAMS, false, ['encrypt', 'decrypt']);
    }
    const pair = await pairPromise;
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pair.publicKey, raw);
    await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, pair.privateKey, wrapped);
  };
}

function makeRsaOaepWrapDetail() {
  return async function rsaWrapDetail() {
    const pair = await crypto.subtle.generateKey(RSA_OAEP_PARAMS, false, ['encrypt', 'decrypt']);
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pair.publicKey, raw);
    await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, pair.privateKey, wrapped);
    return { iv: null, ciphertext: new Uint8Array(wrapped), aead: false };
  };
}

async function probeHmacSha256() {
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      crypto.getRandomValues(new Uint8Array(32)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    );
    const payload = new Uint8Array(16);
    const sig = await crypto.subtle.sign('HMAC', key, payload);
    return crypto.subtle.verify('HMAC', key, sig, payload);
  } catch {
    return false;
  }
}

function makeHmacSha256Bench() {
  return async function benchHmac(data) {
    const key = await crypto.subtle.importKey(
      'raw',
      crypto.getRandomValues(new Uint8Array(32)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    );
    const sig = await crypto.subtle.sign('HMAC', key, data);
    const ok = await crypto.subtle.verify('HMAC', key, sig, data);
    if (!ok) throw new Error('HMAC verification failed.');
  };
}

function makeHmacSha256Detail() {
  return async function hmacDetail(messageBytes) {
    const key = await crypto.subtle.importKey(
      'raw',
      crypto.getRandomValues(new Uint8Array(32)),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    );
    const sig = await crypto.subtle.sign('HMAC', key, messageBytes);
    const ok = await crypto.subtle.verify('HMAC', key, sig, messageBytes);
    if (!ok) throw new Error('HMAC verification failed.');
    return { iv: null, ciphertext: new Uint8Array(sig), aead: false };
  };
}

async function probePbkdf2() {
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      utf8ToBytes(PBKDF2_LAB_PASSWORD),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
      keyMaterial,
      256,
    );
    return true;
  } catch {
    return false;
  }
}

function makePbkdf2Bench() {
  return async function benchPbkdf2() {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      utf8ToBytes(PBKDF2_LAB_PASSWORD),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
      keyMaterial,
      256,
    );
  };
}

function makePbkdf2Detail() {
  return async function pbkdf2Detail() {
    await makePbkdf2Bench()();
    return { iv: null, ciphertext: null, aead: null };
  };
}

/**
 * @typedef {object} LiveAlgorithmDefinition
 * @property {string} id
 * @property {string} name
 * @property {string} source
 * @property {string} hint
 * @property {boolean} webCryptoAvailable
 * @property {(data: BufferSource) => Promise<void>} bench
 * @property {(plaintext: Uint8Array) => Promise<{ iv: Uint8Array | null, ciphertext: Uint8Array | null, aead: boolean | null }>} detail
 * @property {number} [messageTimingRepeats] Override inner loops per timed sample (RSA/PBKDF2 use 1).
 * @property {number} [messageSampleRounds] Override median sample count for message lab.
 * @property {boolean} [throughputEligible] Include in fixed-size throughput compare (default true).
 */

function unavailableAesHint(keyBits) {
  if (keyBits === 192) {
    return 'AES-192 exists in the standard, but many browsers only implement 128-bit and 256-bit AES keys in Web Crypto.';
  }
  return 'This AES variant is not available in this browser Web Crypto.';
}

/** @returns {Promise<LiveAlgorithmDefinition[]>} */
export async function getLiveAlgorithmDefinitions() {
  if (liveDefinitionsCache) return liveDefinitionsCache;

  /** @type {LiveAlgorithmDefinition[]} */
  const defs = [];

  for (const bits of AES_KEY_BITS) {
    const ok = await probeAesMode('AES-GCM', bits);
    defs.push({
      id: `aes-gcm-${bits}`,
      name: `AES-GCM (${bits}-bit)`,
      source: 'Live (Web Crypto)',
      hint: ok
        ? bits === 256
          ? 'AEAD. Vault bulk encryption uses AES-256-GCM.'
          : 'AEAD measured in this browser. AES block size is always 128 bits.'
        : unavailableAesHint(bits),
      webCryptoAvailable: ok,
      bench: makeAesGcmBench(bits),
      detail: makeAesGcmDetail(bits),
    });
  }

  for (const bits of AES_KEY_BITS) {
    const ok = await probeAesMode('AES-CBC', bits);
    defs.push({
      id: `aes-cbc-${bits}`,
      name: `AES-CBC (${bits}-bit)`,
      source: 'Live (confidentiality only, not AEAD)',
      hint: ok
        ? 'CBC mode without authentication. Teaching comparison only.'
        : unavailableAesHint(bits),
      webCryptoAvailable: ok,
      bench: makeAesCbcBench(bits),
      detail: makeAesCbcDetail(bits),
    });
  }

  for (const bits of AES_KEY_BITS) {
    const ok = await probeAesCtr(bits);
    defs.push({
      id: `aes-ctr-${bits}`,
      name: `AES-CTR (${bits}-bit)`,
      source: 'Live (stream-style counter mode, not AEAD)',
      hint: ok
        ? 'CTR mode. No GCM-style tag; compare modes and key sizes only.'
        : unavailableAesHint(bits),
      webCryptoAvailable: ok,
      bench: makeAesCtrBench(bits),
      detail: makeAesCtrDetail(bits),
    });
  }

  const rsaOk = await probeRsaOaepWrap();
  defs.push({
    id: 'rsa-oaep-2048-wrap',
    name: 'RSA-OAEP-2048 (32-byte key wrap)',
    source: 'Live (Web Crypto, hybrid like Vault)',
    hint: rsaOk
      ? 'Generate RSA-2048, wrap and unwrap a 32-byte AES key (OAEP-SHA-256). Slow; mirrors Vault key wrapping, not bulk AES.'
      : 'RSA-OAEP-2048 is not available in this browser Web Crypto.',
    webCryptoAvailable: rsaOk,
    messageTimingRepeats: 1,
    messageSampleRounds: 5,
    throughputEligible: false,
    bench: makeRsaOaepWrapBench(),
    detail: makeRsaOaepWrapDetail(),
  });

  const hmacOk = await probeHmacSha256();
  defs.push({
    id: 'hmac-sha256',
    name: 'HMAC-SHA256',
    source: 'Live (Web Crypto, authenticate only)',
    hint: hmacOk
      ? 'Sign and verify your message bytes. Integrity only, not confidentiality. Compare with AEAD ciphers.'
      : 'HMAC-SHA256 is not available in this browser Web Crypto.',
    webCryptoAvailable: hmacOk,
    bench: makeHmacSha256Bench(),
    detail: makeHmacSha256Detail(),
  });

  const pbkdf2Ok = await probePbkdf2();
  defs.push({
    id: 'pbkdf2-sha256',
    name: `PBKDF2-SHA-256 (${PBKDF2_ITERATIONS.toLocaleString()} iter)`,
    source: 'Live (Web Crypto, key derivation)',
    hint: pbkdf2Ok
      ? `Derive 256 bits from a fixed lab password (same iteration count as Vault key unlock: ${PBKDF2_ITERATIONS.toLocaleString()}). Ignores message size.`
      : 'PBKDF2 is not available in this browser Web Crypto.',
    webCryptoAvailable: pbkdf2Ok,
    messageTimingRepeats: 1,
    messageSampleRounds: 3,
    throughputEligible: false,
    bench: makePbkdf2Bench(),
    detail: makePbkdf2Detail(),
  });

  const chachaOk = await isChaCha20Poly1305Supported();
  defs.push({
    id: 'chacha',
    name: 'ChaCha20-Poly1305',
    source: 'Live (Web Crypto)',
    hint: chachaOk
      ? 'AEAD via Web Crypto when the browser supports it.'
      : 'Listed for the syllabus; not available in this browser Web Crypto.',
    webCryptoAvailable: chachaOk,
    bench: async (data) => {
      if (!chachaOk) throw new Error('ChaCha20-Poly1305 is not supported in this browser.');
      const key = await createChaCha20Poly1305Key();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt({ name: 'ChaCha20-Poly1305', iv }, key, data);
      await crypto.subtle.decrypt({ name: 'ChaCha20-Poly1305', iv }, key, encrypted);
    },
    detail: async (plaintext) => {
      if (!chachaOk) throw new Error('ChaCha20-Poly1305 is not supported in this browser.');
      const key = await createChaCha20Poly1305Key();
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt({ name: 'ChaCha20-Poly1305', iv }, key, plaintext);
      await crypto.subtle.decrypt({ name: 'ChaCha20-Poly1305', iv }, key, encrypted);
      return { iv, ciphertext: new Uint8Array(encrypted), aead: true };
    },
  });

  liveDefinitionsCache = defs;
  return defs;
}

export function clearLiveAlgorithmCache() {
  liveDefinitionsCache = null;
}

/** @param {string} id */
export async function getLiveAlgorithmById(id) {
  const defs = await getLiveAlgorithmDefinitions();
  return defs.find((item) => item.id === id) ?? null;
}

export const DEFAULT_LIVE_ALGORITHM_ID = 'aes-gcm-256';