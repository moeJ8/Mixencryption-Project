import { bytesToBase64, base64ToBytes } from './encoding';
import { toCryptoUserError } from './errors';

/** Modern Chromium uses raw-secret for ChaCha20-Poly1305; older builds accept raw. */
const CHACHA_KEY_FORMATS = ['raw-secret', 'raw'];

/**
 * @param {BufferSource} keyBytes
 * @param {boolean} extractable
 * @param {KeyUsage[]} usages
 */
export async function importChaChaSessionKey(keyBytes, extractable, usages) {
  let lastError;
  for (const format of CHACHA_KEY_FORMATS) {
    try {
      return await crypto.subtle.importKey(
        format,
        keyBytes,
        { name: 'ChaCha20-Poly1305' },
        extractable,
        usages,
      );
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('ChaCha20-Poly1305 import failed.');
}

/** @param {boolean} extractable */
export async function generateChaChaVaultSessionKey(extractable) {
  try {
    return await crypto.subtle.generateKey({ name: 'ChaCha20-Poly1305' }, extractable, [
      'encrypt',
      'decrypt',
    ]);
  } catch {
    const keyBytes = crypto.getRandomValues(new Uint8Array(32));
    return importChaChaSessionKey(keyBytes, extractable, ['encrypt', 'decrypt']);
  }
}

/**
 * @param {CryptoKey} chachaKey
 * @param {CryptoKey} rsaPublicKey
 */
export async function wrapChaChaSessionKeyWithRsa(chachaKey, rsaPublicKey) {
  let lastError;
  for (const format of CHACHA_KEY_FORMATS) {
    try {
      const wrapped = await crypto.subtle.wrapKey(
        format,
        chachaKey,
        rsaPublicKey,
        { name: 'RSA-OAEP' },
      );
      return bytesToBase64(new Uint8Array(wrapped));
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('ChaCha session key wrap failed.');
}

/**
 * @param {string} wrappedKeyB64
 * @param {CryptoKey} rsaPrivateKey
 */
export async function unwrapChaChaSessionKeyFromRsa(wrappedKeyB64, rsaPrivateKey) {
  const wrapped = base64ToBytes(wrappedKeyB64);
  let lastError;
  for (const format of CHACHA_KEY_FORMATS) {
    try {
      return await crypto.subtle.unwrapKey(
        format,
        wrapped,
        rsaPrivateKey,
        { name: 'RSA-OAEP' },
        { name: 'ChaCha20-Poly1305' },
        false,
        ['decrypt'],
      );
    } catch (err) {
      lastError = err;
    }
  }
  throw toCryptoUserError();
}