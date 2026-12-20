const AES_GCM_IV_BYTES = 12;
const AES_CBC_IV_BYTES = 16;

let chachaSupportedCache = null;

export async function createChaCha20Poly1305Key() {
  return crypto.subtle.generateKey({ name: 'ChaCha20-Poly1305' }, false, ['encrypt', 'decrypt']);
}

export async function isChaCha20Poly1305Supported() {
  if (chachaSupportedCache !== null) return chachaSupportedCache;
  try {
    const key = await createChaCha20Poly1305Key();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const payload = crypto.getRandomValues(new Uint8Array(32));
    const ciphertext = await crypto.subtle.encrypt({ name: 'ChaCha20-Poly1305', iv }, key, payload);
    await crypto.subtle.decrypt({ name: 'ChaCha20-Poly1305', iv }, key, ciphertext);
    chachaSupportedCache = true;
  } catch {
    try {
      const keyBytes = crypto.getRandomValues(new Uint8Array(32));
      let key;
      try {
        key = await crypto.subtle.importKey(
          'raw-secret',
          keyBytes,
          { name: 'ChaCha20-Poly1305' },
          false,
          ['encrypt', 'decrypt'],
        );
      } catch {
        key = await crypto.subtle.importKey(
          'raw',
          keyBytes,
          { name: 'ChaCha20-Poly1305' },
          false,
          ['encrypt', 'decrypt'],
        );
      }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const payload = crypto.getRandomValues(new Uint8Array(32));
      const ciphertext = await crypto.subtle.encrypt({ name: 'ChaCha20-Poly1305', iv }, key, payload);
      await crypto.subtle.decrypt({ name: 'ChaCha20-Poly1305', iv }, key, ciphertext);
      chachaSupportedCache = true;
    } catch {
      chachaSupportedCache = false;
    }
  }
  return chachaSupportedCache;
}

export async function benchAesGcmRoundTrip(data) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_BYTES));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
}

export async function benchAesCbcRoundTrip(data) {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-CBC', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  const iv = crypto.getRandomValues(new Uint8Array(AES_CBC_IV_BYTES));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, data);
  await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, encrypted);
}

export async function benchChaChaRoundTrip(data) {
  if (!(await isChaCha20Poly1305Supported())) {
    throw new Error('ChaCha20-Poly1305 is not supported in this browser.');
  }
  const key = await createChaCha20Poly1305Key();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'ChaCha20-Poly1305', iv }, key, data);
  await crypto.subtle.decrypt({ name: 'ChaCha20-Poly1305', iv }, key, encrypted);
}

export const REFERENCE_ALGORITHMS = [
  { id: 'aes-ccm', name: 'AES-CCM (256-bit)', source: 'Reference (documented)' },
  { id: '3des', name: 'Triple DES (3DES-CBC)', source: 'Reference (documented)' },
  { id: 'des', name: 'DES (56-bit)', source: 'Reference (documented)' },
  { id: 'rc5', name: 'RC5', source: 'Reference (documented)' },
  { id: 'rc6', name: 'RC6', source: 'Reference (documented)' },
];

/** Placeholder medians for report-backed reference rows (seconds). */
export const REFERENCE_MEDIANS_SEC = {
  'aes-ccm': 0.012,
  '3des': 0.085,
  des: 0.11,
  rc5: 0.02,
  rc6: 0.022,
};