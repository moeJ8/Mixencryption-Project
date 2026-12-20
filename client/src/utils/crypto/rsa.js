import { arrayBufferToPem, pemToArrayBuffer } from './encoding';

const RSA_ALG = {
  name: 'RSA-OAEP',
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: 'SHA-256',
};

export async function generateRsaKeyPair() {
  return crypto.subtle.generateKey(RSA_ALG, true, ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']);
}

export async function exportKeyPairPem(keyPair) {
  const [publicSpki, privatePkcs8] = await Promise.all([
    crypto.subtle.exportKey('spki', keyPair.publicKey),
    crypto.subtle.exportKey('pkcs8', keyPair.privateKey),
  ]);

  const [publicKeyPem, privateKeyPem] = await Promise.all([
    arrayBufferToPem('PUBLIC KEY', publicSpki),
    arrayBufferToPem('PRIVATE KEY', privatePkcs8),
  ]);

  return { publicKeyPem, privateKeyPem, publicKey: keyPair.publicKey, privateKey: keyPair.privateKey };
}

export async function importPublicKeyFromPem(publicKeyPem) {
  return crypto.subtle.importKey(
    'spki',
    pemToArrayBuffer(publicKeyPem),
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    true,
    ['encrypt', 'wrapKey'],
  );
}

export async function importPrivateKeyFromPem(privateKeyPem) {
  return crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKeyPem),
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['decrypt', 'unwrapKey'],
  );
}