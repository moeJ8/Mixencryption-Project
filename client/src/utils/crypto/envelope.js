import { bytesToBase64, base64ToBytes, utf8ToBytes, bytesToUtf8 } from './encoding';
import { aesGcmEncrypt, aesGcmDecryptFromParts, buildAadBytes, partsToApiFields } from './aesGcm';
import { chachaPolyDecryptFromParts, chachaPolyEncrypt, chachaPartsToApiFields } from './chachaPoly';
import {
  importChaChaSessionKey,
  unwrapChaChaSessionKeyFromRsa,
  wrapChaChaSessionKeyWithRsa,
} from './chachaVaultKey';
import { deflateRaw, inflateRaw, isDeflateSupported } from './deflate';
import { toCryptoUserError } from './errors';
import { normalizeEnvelopeBuildOptions } from './envelopeOptions';
import { DEFAULT_VAULT_PIPELINE_ID, normalizeVaultPipelineId } from './pipelines';

async function wrapRawKeyWithRsa(rawKeyBytes, publicKey) {
  const wrappedBuffer = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, rawKeyBytes);
  return bytesToBase64(new Uint8Array(wrappedBuffer));
}

async function unwrapBulkKeyFromRsa(wrappedKeyB64, privateKey, pipelineId) {
  try {
    if (pipelineId === 'hybrid-chacha-rsa') {
      try {
        return await unwrapChaChaSessionKeyFromRsa(wrappedKeyB64, privateKey);
      } catch {
        const wrapped = base64ToBytes(wrappedKeyB64);
        const raw = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, wrapped);
        return importChaChaSessionKey(new Uint8Array(raw), false, ['decrypt']);
      }
    }
    const wrapped = base64ToBytes(wrappedKeyB64);
    const raw = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, wrapped);
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  } catch {
    throw toCryptoUserError();
  }
}

/**
 * @param {string | Uint8Array} plaintext
 * @param {CryptoKey} publicKey
 * @param {object} aadMeta
 * @param {import('./pipelines').VaultPipelineId} [pipelineId]
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} [buildOptions]
 */
export async function buildEnvelope(
  plaintext,
  publicKey,
  aadMeta,
  pipelineId = DEFAULT_VAULT_PIPELINE_ID,
  buildOptions = {},
) {
  return assembleEnvelope(plaintext, publicKey, aadMeta, pipelineId, buildOptions, null);
}

export async function openEnvelopeToBytes(envelope, privateKey, aadMeta) {
  const pipelineId = normalizeVaultPipelineId(envelope.pipeline);
  const additionalData = buildAadBytes(aadMeta);
  const bulkKey = await unwrapBulkKeyFromRsa(envelope.wrappedKey, privateKey, pipelineId);

  const parts = {
    ciphertext: envelope.ciphertext,
    iv: envelope.iv,
    authTag: envelope.authTag,
    additionalData,
  };

  const plainBuffer =
    pipelineId === 'hybrid-chacha-rsa'
      ? await chachaPolyDecryptFromParts(parts, bulkKey)
      : await aesGcmDecryptFromParts(parts, bulkKey);

  return bytesAfterDecryption(new Uint8Array(plainBuffer), envelope);
}

export async function openEnvelopeAsText(envelope, privateKey, aadMeta) {
  const bytes = await openEnvelopeToBytes(envelope, privateKey, aadMeta);
  return bytesToUtf8(bytes);
}

export async function openEnvelopeWithTamperedCiphertext(envelope, privateKey, aadMeta) {
  const bytes = base64ToBytes(envelope.ciphertext);
  if (bytes.length === 0) throw toCryptoUserError();
  bytes[0] ^= 0x01;
  const tampered = {
    ...envelope,
    ciphertext: bytesToBase64(bytes),
  };
  return openEnvelopeToBytes(tampered, privateKey, aadMeta);
}

/** @param {object} apiBody Payload from buildEnvelope */
export function apiBodyToDecryptEnvelope(apiBody) {
  return {
    ciphertext: apiBody.ciphertext,
    iv: apiBody.iv,
    authTag: apiBody.authTag,
    wrappedKey: apiBody.wrappedKey,
    pipeline: apiBody.pipeline,
    metadata: apiBody.metadata,
  };
}

function elapsedSeconds(startMs) {
  return (performance.now() - startMs) / 1000;
}

function envelopeMetadata(aadMeta, originalPlainSize, compressedSize) {
  return {
    fileName: aadMeta.fileName,
    mimeType: aadMeta.mimeType || 'text/plain',
    originalSize: aadMeta.originalSize ?? originalPlainSize,
    compressedSize,
  };
}

/**
 * @param {Uint8Array} plaintextBytes Uncompressed input
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} buildOptions
 * @param {{ compress?: number } | null} timingsSec
 */
async function bytesForEncryption(plaintextBytes, buildOptions, timingsSec) {
  const { compressBeforeEncrypt } = normalizeEnvelopeBuildOptions(buildOptions);
  if (!compressBeforeEncrypt) {
    return { bytesToEncrypt: plaintextBytes, compressedSize: null };
  }
  if (!isDeflateSupported()) {
    throw new Error('DEFLATE compression is not supported in this browser.');
  }
  const startMs = performance.now();
  const compressed = await deflateRaw(plaintextBytes);
  if (timingsSec) {
    timingsSec.compress = elapsedSeconds(startMs);
  }
  return { bytesToEncrypt: compressed, compressedSize: compressed.byteLength };
}

async function bytesAfterDecryption(cipherPlainBytes, envelope) {
  const compressedSize = envelope.metadata?.compressedSize;
  if (compressedSize == null) {
    return cipherPlainBytes;
  }
  if (!isDeflateSupported()) {
    throw new Error('DEFLATE decompression is not supported in this browser.');
  }
  return inflateRaw(cipherPlainBytes);
}

/**
 * @param {string | Uint8Array} plaintext
 * @param {CryptoKey} publicKey
 * @param {object} aadMeta
 * @param {import('./pipelines').VaultPipelineId} pipelineId
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} [buildOptions]
 * @param {{ compress: number, bulk: number, wrap: number } | null} [timingsSec]
 */
async function assembleEnvelope(plaintext, publicKey, aadMeta, pipelineId, buildOptions, timingsSec) {
  const normalized = normalizeVaultPipelineId(pipelineId);
  const plaintextBytes =
    plaintext instanceof Uint8Array ? plaintext : utf8ToBytes(String(plaintext));
  const originalPlainSize = plaintextBytes.byteLength;
  const { bytesToEncrypt, compressedSize } = await bytesForEncryption(
    plaintextBytes,
    buildOptions,
    timingsSec,
  );

  if (normalized === 'hybrid-chacha-rsa') {
    let bulkStart = performance.now();
    const { chachaKey, iv, ciphertext, authTag, additionalData } = await chachaPolyEncrypt(
      bytesToEncrypt,
      aadMeta,
    );
    if (timingsSec) timingsSec.bulk = elapsedSeconds(bulkStart);

    let wrapStart = performance.now();
    const wrappedKey = await wrapChaChaSessionKeyWithRsa(chachaKey, publicKey);
    if (timingsSec) timingsSec.wrap = elapsedSeconds(wrapStart);

    const fields = chachaPartsToApiFields(iv, ciphertext, authTag);
    return {
      apiBody: {
        ...fields,
        wrappedKey,
        pipeline: normalized,
        metadata: envelopeMetadata(aadMeta, originalPlainSize, compressedSize),
      },
      preview: {
        ...fields,
        wrappedKey,
        pipeline: normalized,
        aad: bytesToBase64(additionalData),
      },
    };
  }

  let bulkStart = performance.now();
  const { aesKey, iv, ciphertext, authTag, additionalData } = await aesGcmEncrypt(
    bytesToEncrypt,
    aadMeta,
  );
  if (timingsSec) timingsSec.bulk = elapsedSeconds(bulkStart);

  let wrapStart = performance.now();
  const rawAes = await crypto.subtle.exportKey('raw', aesKey);
  const wrappedKey = await wrapRawKeyWithRsa(new Uint8Array(rawAes), publicKey);
  if (timingsSec) timingsSec.wrap = elapsedSeconds(wrapStart);

  const fields = partsToApiFields(iv, ciphertext, authTag);
  return {
    apiBody: {
      ...fields,
      wrappedKey,
      pipeline: normalized,
      metadata: envelopeMetadata(aadMeta, originalPlainSize, compressedSize),
    },
    preview: {
      ...fields,
      wrappedKey,
      pipeline: normalized,
      aad: bytesToBase64(additionalData),
    },
  };
}

/**
 * Same as buildEnvelope with per-step timings for hybrid benchmarks.
 * @param {string | Uint8Array} plaintext
 * @param {CryptoKey} publicKey
 * @param {object} aadMeta
 * @param {import('./pipelines').VaultPipelineId} [pipelineId]
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} [buildOptions]
 */
export async function buildEnvelopeWithTimings(
  plaintext,
  publicKey,
  aadMeta,
  pipelineId = DEFAULT_VAULT_PIPELINE_ID,
  buildOptions = {},
) {
  const timingsSec = { compress: 0, bulk: 0, wrap: 0 };
  const { apiBody, preview } = await assembleEnvelope(
    plaintext,
    publicKey,
    aadMeta,
    pipelineId,
    buildOptions,
    timingsSec,
  );
  return { apiBody, preview, timingsSec };
}

/**
 * Same as openEnvelopeToBytes with RSA unwrap vs bulk AEAD timings.
 * @param {object} envelope
 * @param {CryptoKey} privateKey
 * @param {object} aadMeta
 */
export async function openEnvelopeWithTimings(envelope, privateKey, aadMeta) {
  const pipelineId = normalizeVaultPipelineId(envelope.pipeline);
  const additionalData = buildAadBytes(aadMeta);
  const timingsSec = { unwrap: 0, bulk: 0 };

  let unwrapStart = performance.now();
  const bulkKey = await unwrapBulkKeyFromRsa(envelope.wrappedKey, privateKey, pipelineId);
  timingsSec.unwrap = elapsedSeconds(unwrapStart);

  const parts = {
    ciphertext: envelope.ciphertext,
    iv: envelope.iv,
    authTag: envelope.authTag,
    additionalData,
  };

  let bulkStart = performance.now();
  const plainBuffer =
    pipelineId === 'hybrid-chacha-rsa'
      ? await chachaPolyDecryptFromParts(parts, bulkKey)
      : await aesGcmDecryptFromParts(parts, bulkKey);
  let plainBytes = new Uint8Array(plainBuffer);
  plainBytes = await bytesAfterDecryption(plainBytes, envelope);
  timingsSec.bulk = elapsedSeconds(bulkStart);

  return {
    plainBytes,
    timingsSec,
  };
}