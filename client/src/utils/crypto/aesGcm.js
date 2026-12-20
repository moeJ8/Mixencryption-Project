import { bytesToBase64, base64ToBytes, utf8ToBytes } from './encoding';
import { AES_GCM_IV_BYTES } from './constants';
import { toCryptoUserError } from './errors';

export function buildAadBytes(aadMeta) {
  return utf8ToBytes(
    JSON.stringify({
      ownerId: aadMeta.ownerId,
      fileName: aadMeta.fileName,
      originalSize: aadMeta.originalSize,
    }),
  );
}

export async function aesGcmEncrypt(plaintextBytes, aadMeta) {
  const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_BYTES));
  const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
    'wrapKey',
    'unwrapKey',
  ]);

  const additionalData = buildAadBytes(aadMeta);
  const ciphertextWithTag = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData },
    aesKey,
    plaintextBytes,
  );

  const combined = new Uint8Array(ciphertextWithTag);
  const tagLength = 16;
  const ciphertext = combined.slice(0, combined.length - tagLength);
  const authTag = combined.slice(combined.length - tagLength);

  return {
    aesKey,
    iv,
    ciphertext,
    authTag,
    additionalData,
  };
}

export async function aesGcmDecryptFromParts(
  { ciphertext, iv, authTag, additionalData },
  aesKey,
) {
  try {
    const ivBytes = iv instanceof Uint8Array ? iv : base64ToBytes(iv);
    const ctBytes = ciphertext instanceof Uint8Array ? ciphertext : base64ToBytes(ciphertext);
    const tagBytes = authTag instanceof Uint8Array ? authTag : base64ToBytes(authTag);
    const combined = new Uint8Array(ctBytes.length + tagBytes.length);
    combined.set(ctBytes, 0);
    combined.set(tagBytes, ctBytes.length);

    return await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes, additionalData },
      aesKey,
      combined,
    );
  } catch {
    throw toCryptoUserError();
  }
}

export function partsToApiFields(iv, ciphertext, authTag) {
  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(ciphertext),
    authTag: bytesToBase64(authTag),
  };
}