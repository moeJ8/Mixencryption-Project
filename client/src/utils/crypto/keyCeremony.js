import { fetchMyKeyMaterial, registerKeys } from '../../services/keysService';
import { generateRsaKeyPair, exportKeyPairPem, importPublicKeyFromPem, importPrivateKeyFromPem } from './rsa';
import { wrapPrivateKeyPem, unwrapPrivateKeyPem } from './kdf';

export async function ensureKeysUnlocked(password, hasCryptoKeys) {
  if (!hasCryptoKeys) {
    const pair = await generateRsaKeyPair();
    const exported = await exportKeyPairPem(pair);
    const wrap = await wrapPrivateKeyPem(exported.privateKeyPem, password);
    await registerKeys({
      publicKeyPem: exported.publicKeyPem,
      wrappedPrivateKey: wrap.wrappedPrivateKey,
      wrapIv: wrap.wrapIv,
      kdfSalt: wrap.kdfSalt,
      kdfIterations: wrap.kdfIterations,
    });
    return {
      publicKey: exported.publicKey,
      privateKey: exported.privateKey,
      publicKeyPem: exported.publicKeyPem,
      created: true,
    };
  }

  let material;
  try {
    material = await fetchMyKeyMaterial();
  } catch (err) {
    if (err.response?.status === 404) {
      return ensureKeysUnlocked(password, false);
    }
    throw err;
  }

  const privateKeyPem = await unwrapPrivateKeyPem(material, password);
  const [publicKey, privateKey] = await Promise.all([
    importPublicKeyFromPem(material.publicKeyPem),
    importPrivateKeyFromPem(privateKeyPem),
  ]);

  return {
    publicKey,
    privateKey,
    publicKeyPem: material.publicKeyPem,
    created: false,
  };
}

/** Re-wrap RSA private key after the account password changes (client must run while old wrap is still valid). */
export async function rewrapKeysAfterPasswordChange(currentPassword, newPassword) {
  const material = await fetchMyKeyMaterial();
  const privateKeyPem = await unwrapPrivateKeyPem(material, currentPassword);
  const wrap = await wrapPrivateKeyPem(privateKeyPem, newPassword);
  await registerKeys({
    publicKeyPem: material.publicKeyPem,
    wrappedPrivateKey: wrap.wrappedPrivateKey,
    wrapIv: wrap.wrapIv,
    kdfSalt: wrap.kdfSalt,
    kdfIterations: wrap.kdfIterations,
  });
}