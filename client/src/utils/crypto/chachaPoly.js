import { bytesToBase64, base64ToBytes } from './encoding';
import { buildAadBytes } from './aesGcm';
import { generateChaChaVaultSessionKey } from './chachaVaultKey';
import { toCryptoUserError } from './errors';

const CHACHA_IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

export async function chachaPolyEncrypt(plaintextBytes, aadMeta) {
  const iv = crypto.getRandomValues(new Uint8Array(CHACHA_IV_BYTES));
  const chachaKey = await generateChaChaVaultSessionKey(true);
  const additionalData = buildAadBytes(aadMeta);
  const ciphertextWithTag = await crypto.subtle.encrypt(
    { name: 'ChaCha20-Poly1305', iv, additionalData },
    chachaKey,
    plaintextBytes,
  );

  const combined = new Uint8Array(ciphertextWithTag);
  const ciphertext = combined.slice(0, combined.length - AUTH_TAG_BYTES);
  const authTag = combined.slice(combined.length - AUTH_TAG_BYTES);

  return {
    chachaKey,
    iv,
    ciphertext,
    authTag,
    additionalData,
  };
}

export async function chachaPolyDecryptFromParts(
  { ciphertext, iv, authTag, additionalData },
  chachaKey,
) {
  try {
    const ivBytes = iv instanceof Uint8Array ? iv : base64ToBytes(iv);
    const ctBytes = ciphertext instanceof Uint8Array ? ciphertext : base64ToBytes(ciphertext);
    const tagBytes = authTag instanceof Uint8Array ? authTag : base64ToBytes(authTag);
    const combined = new Uint8Array(ctBytes.length + tagBytes.length);
    combined.set(ctBytes, 0);
    combined.set(tagBytes, ctBytes.length);

    return await crypto.subtle.decrypt(
      { name: 'ChaCha20-Poly1305', iv: ivBytes, additionalData },
      chachaKey,
      combined,
    );
  } catch {
    throw toCryptoUserError();
  }
}

export function chachaPartsToApiFields(iv, ciphertext, authTag) {
  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(ciphertext),
    authTag: bytesToBase64(authTag),
  };
}