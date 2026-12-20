import { bytesToBase64, base64ToBytes, utf8ToBytes } from './encoding';
import { PBKDF2_ITERATIONS, WRAP_IV_BYTES } from './constants';

async function deriveAesKeyFromPassword(password, saltBytes, iterations) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    utf8ToBytes(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function wrapPrivateKeyPem(privateKeyPem, password, iterations = PBKDF2_ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(WRAP_IV_BYTES));
  const aesKey = await deriveAesKeyFromPassword(password, salt, iterations);
  const plain = utf8ToBytes(privateKeyPem);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    plain,
  );

  return {
    wrappedPrivateKey: bytesToBase64(new Uint8Array(ciphertext)),
    wrapIv: bytesToBase64(iv),
    kdfSalt: bytesToBase64(salt),
    kdfIterations: iterations,
  };
}

export async function unwrapPrivateKeyPem(wrapMaterial, password) {
  const salt = base64ToBytes(wrapMaterial.kdfSalt);
  const iv = base64ToBytes(wrapMaterial.wrapIv);
  const iterations = wrapMaterial.kdfIterations;
  const aesKey = await deriveAesKeyFromPassword(password, salt, iterations);
  const ciphertext = base64ToBytes(wrapMaterial.wrappedPrivateKey);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext,
  );

  return new TextDecoder().decode(plainBuffer);
}