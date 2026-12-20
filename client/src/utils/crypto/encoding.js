/** Browsers cap `crypto.getRandomValues` to 65,536 bytes per call (WHATWG). */
const RANDOM_VALUES_MAX_BYTES = 65536;

export function fillRandomBytes(length) {
  const bytes = new Uint8Array(length);
  for (let offset = 0; offset < length; offset += RANDOM_VALUES_MAX_BYTES) {
    const slice = bytes.subarray(offset, Math.min(offset + RANDOM_VALUES_MAX_BYTES, length));
    crypto.getRandomValues(slice);
  }
  return bytes;
}

export function bytesToBase64(bytes) {
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function utf8ToBytes(text) {
  return new TextEncoder().encode(text);
}

export function bytesToHex(bytes, maxBytes = bytes.length) {
  const limit = Math.min(bytes.length, maxBytes);
  let hex = '';
  for (let i = 0; i < limit; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  if (bytes.length > limit) hex += '…';
  return hex;
}

export function bytesToUtf8(bytes) {
  return new TextDecoder().decode(bytes);
}

export function pemToArrayBuffer(pem) {
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s/g, '');
  return base64ToBytes(b64).buffer;
}

export async function arrayBufferToPem(label, buffer) {
  const b64 = bytesToBase64(new Uint8Array(buffer));
  const lines = b64.match(/.{1,64}/g) || [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`;
}