import { fillRandomBytes } from './encoding';
import {
  apiBodyToDecryptEnvelope,
  buildEnvelopeWithTimings,
  openEnvelopeWithTimings,
} from './envelope';
import { normalizeVaultPipelineId } from './pipelines';
import {
  WARMUP_ROUNDS,
  benchRoundsForPayloadSize,
  median,
  throughputMbPerSec,
} from './timingStats';

/**
 * Stored envelope size for R_size (JSON body length as sent to the API).
 * @param {object} apiBody
 */
export function estimateEnvelopeStoredBytes(apiBody) {
  return JSON.stringify(apiBody).length;
}

/**
 * @param {string} ownerId
 * @param {string} sizeLabel
 * @param {number} sizeBytes
 */
export function syntheticAadMeta(ownerId, sizeLabel, sizeBytes) {
  const safeLabel = sizeLabel.replace(/\s+/g, '-').toLowerCase();
  return {
    ownerId,
    fileName: `bench-${safeLabel}.bin`,
    mimeType: 'application/octet-stream',
    originalSize: sizeBytes,
  };
}

function bytesEqual(a, b) {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * @typedef {{
 *   encrypt: { compress: number, bulk: number, wrap: number },
 *   decrypt: { unwrap: number, bulk: number },
 *   totalSec: number,
 *   rSize: number,
 * }} HybridRoundSample
 */

/**
 * @param {object} params
 * @param {Uint8Array} params.plaintextBytes
 * @param {CryptoKey} params.publicKey
 * @param {CryptoKey} params.privateKey
 * @param {object} params.aadMeta
 * @param {import('./pipelines').VaultPipelineId} params.pipelineId
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} [params.buildOptions]
 * @returns {Promise<HybridRoundSample>}
 */
export async function runSingleHybridRound({
  plaintextBytes,
  publicKey,
  privateKey,
  aadMeta,
  pipelineId,
  buildOptions = {},
}) {
  const normalized = normalizeVaultPipelineId(pipelineId);
  const { apiBody, timingsSec: encryptTimings } = await buildEnvelopeWithTimings(
    plaintextBytes,
    publicKey,
    aadMeta,
    normalized,
    buildOptions,
  );
  const envelope = apiBodyToDecryptEnvelope(apiBody);
  const { plainBytes, timingsSec: decryptTimings } = await openEnvelopeWithTimings(
    envelope,
    privateKey,
    aadMeta,
  );

  if (!bytesEqual(plaintextBytes, plainBytes)) {
    throw new Error('Hybrid benchmark round-trip produced mismatched plaintext.');
  }

  const plainSize = plaintextBytes.byteLength;
  const rSize = plainSize > 0 ? estimateEnvelopeStoredBytes(apiBody) / plainSize : 0;
  const totalSec =
    encryptTimings.compress +
    encryptTimings.bulk +
    encryptTimings.wrap +
    decryptTimings.unwrap +
    decryptTimings.bulk;

  return {
    encrypt: { ...encryptTimings },
    decrypt: { ...decryptTimings },
    totalSec,
    rSize,
  };
}

async function runWarmupAndBench({
  sizeBytes,
  publicKey,
  privateKey,
  aadMeta,
  pipelineId,
  benchRounds,
  buildOptions,
}) {
  const runOnce = async () => {
    const plaintextBytes = fillRandomBytes(sizeBytes);
    return runSingleHybridRound({
      plaintextBytes,
      publicKey,
      privateKey,
      aadMeta,
      pipelineId,
      buildOptions,
    });
  };

  for (let i = 0; i < WARMUP_ROUNDS; i += 1) {
    await runOnce();
  }

  const samples = [];
  for (let i = 0; i < benchRounds; i += 1) {
    samples.push(await runOnce());
  }

  return samples;
}

function medianSegment(samples, path) {
  const values = samples.map((sample) => {
    if (path === 'totalSec') return sample.totalSec;
    if (path === 'rSize') return sample.rSize;
    const [side, key] = path.split('.');
    return sample[side][key];
  });
  return median(values);
}

/**
 * @typedef {'ladder' | 'vault'} HybridBenchmarkSourceMode
 */

/**
 * @typedef {{
 *   label: string,
 *   sizeBytes: number,
 *   pipelineId: import('./pipelines').VaultPipelineId,
 *   benchRounds: number,
 *   encrypt: { compress: number, bulk: number, wrap: number },
 *   decrypt: { unwrap: number, bulk: number },
 *   totalSec: number,
 *   throughputMbps: number,
 *   rSize: number,
 *   source: HybridBenchmarkSourceMode,
 *   payloadId?: string,
 * }} HybridBenchmarkSizeResult
 */

function envelopeToApiBody(envelope) {
  return {
    ciphertext: envelope.ciphertext,
    iv: envelope.iv,
    authTag: envelope.authTag,
    wrappedKey: envelope.wrappedKey,
    pipeline: envelope.pipeline,
    metadata: envelope.metadata,
  };
}

function aadMetaFromEnvelope(envelope, ownerId) {
  return {
    ownerId,
    fileName: envelope.metadata.fileName,
    originalSize: envelope.metadata.originalSize,
  };
}

/**
 * @param {object} params
 * @param {number} params.sizeBytes
 * @param {string} params.label
 * @param {import('./pipelines').VaultPipelineId} params.pipelineId
 * @param {CryptoKey} params.publicKey
 * @param {CryptoKey} params.privateKey
 * @param {string} params.ownerId
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} [params.buildOptions]
 */
export async function runHybridBenchmarkAtSize({
  sizeBytes,
  label,
  pipelineId,
  publicKey,
  privateKey,
  ownerId,
  buildOptions = {},
}) {
  const aadMeta = syntheticAadMeta(ownerId, label, sizeBytes);
  const normalized = normalizeVaultPipelineId(pipelineId);
  const benchRounds = benchRoundsForPayloadSize(sizeBytes);

  const samples = await runWarmupAndBench({
    sizeBytes,
    publicKey,
    privateKey,
    aadMeta,
    pipelineId: normalized,
    benchRounds,
    buildOptions,
  });

  return {
    label,
    sizeBytes,
    pipelineId: normalized,
    benchRounds,
    source: 'ladder',
    encrypt: {
      compress: medianSegment(samples, 'encrypt.compress'),
      bulk: medianSegment(samples, 'encrypt.bulk'),
      wrap: medianSegment(samples, 'encrypt.wrap'),
    },
    decrypt: {
      unwrap: medianSegment(samples, 'decrypt.unwrap'),
      bulk: medianSegment(samples, 'decrypt.bulk'),
    },
    totalSec: medianSegment(samples, 'totalSec'),
    throughputMbps: throughputMbPerSec(sizeBytes, medianSegment(samples, 'totalSec')),
    rSize: medianSegment(samples, 'rSize'),
  };
}

/**
 * @param {object} params
 * @param {{ label: string, bytes: number }[]} params.sizeOptions
 * @param {import('./pipelines').VaultPipelineId} params.pipelineId
 * @param {CryptoKey} params.publicKey
 * @param {CryptoKey} params.privateKey
 * @param {string} params.ownerId
 * @param {import('./envelopeOptions').EnvelopeBuildOptions} [params.buildOptions]
 * @param {(info: { sizeIndex: number, totalSizes: number, label: string, completed?: number }) => void} [params.onProgress]
 * @returns {Promise<HybridBenchmarkSizeResult[]>}
 */
export async function runHybridBenchmarkLadder({
  sizeOptions,
  pipelineId,
  publicKey,
  privateKey,
  ownerId,
  buildOptions = {},
  onProgress,
}) {
  if (!sizeOptions.length) {
    throw new Error('Select at least one payload size.');
  }

  const results = [];
  const totalSizes = sizeOptions.length;

  for (let sizeIndex = 0; sizeIndex < totalSizes; sizeIndex += 1) {
    const { label, bytes: sizeBytes } = sizeOptions[sizeIndex];
    onProgress?.({ sizeIndex, totalSizes, label, completed: sizeIndex });
    const row = await runHybridBenchmarkAtSize({
      sizeBytes,
      label,
      pipelineId,
      publicKey,
      privateKey,
      ownerId,
      buildOptions,
    });
    results.push(row);
    onProgress?.({ sizeIndex, totalSizes, label, completed: sizeIndex + 1 });
  }

  return results;
}

async function runWarmupAndBenchPlaintext({
  plaintextBytes,
  publicKey,
  privateKey,
  aadMeta,
  pipelineId,
  benchRounds,
  buildOptions,
}) {
  const runOnce = async () =>
    runSingleHybridRound({
      plaintextBytes,
      publicKey,
      privateKey,
      aadMeta,
      pipelineId,
      buildOptions,
    });

  for (let i = 0; i < WARMUP_ROUNDS; i += 1) {
    await runOnce();
  }

  const samples = [];
  for (let i = 0; i < benchRounds; i += 1) {
    samples.push(await runOnce());
  }

  return samples;
}

/**
 * @param {object} params
 * @param {object} params.envelope Full envelope from GET /api/payloads/:id
 * @param {string} params.ownerId
 * @param {CryptoKey} params.publicKey
 * @param {CryptoKey} params.privateKey
 */
export async function runHybridBenchmarkAtVaultEnvelope({
  envelope,
  ownerId,
  publicKey,
  privateKey,
}) {
  const pipelineId = normalizeVaultPipelineId(envelope.pipeline);
  const aadMeta = aadMetaFromEnvelope(envelope, ownerId);
  const sizeBytes = envelope.metadata?.originalSize ?? 0;
  const benchRounds = benchRoundsForPayloadSize(sizeBytes);
  const label = envelope.metadata?.fileName || envelope.id || 'Vault item';

  const decryptShape = apiBodyToDecryptEnvelope(envelopeToApiBody(envelope));
  const { plainBytes } = await openEnvelopeWithTimings(decryptShape, privateKey, aadMeta);

  const rebuildWithCompression = envelope.metadata?.compressedSize != null;
  const samples = await runWarmupAndBenchPlaintext({
    plaintextBytes: plainBytes,
    publicKey,
    privateKey,
    aadMeta,
    pipelineId,
    benchRounds,
    buildOptions: { compressBeforeEncrypt: rebuildWithCompression },
  });

  return {
    label,
    sizeBytes,
    pipelineId,
    benchRounds,
    source: 'vault',
    payloadId: envelope.id,
    encrypt: {
      compress: medianSegment(samples, 'encrypt.compress'),
      bulk: medianSegment(samples, 'encrypt.bulk'),
      wrap: medianSegment(samples, 'encrypt.wrap'),
    },
    decrypt: {
      unwrap: medianSegment(samples, 'decrypt.unwrap'),
      bulk: medianSegment(samples, 'decrypt.bulk'),
    },
    totalSec: medianSegment(samples, 'totalSec'),
    throughputMbps: throughputMbPerSec(sizeBytes, medianSegment(samples, 'totalSec')),
    rSize: medianSegment(samples, 'rSize'),
  };
}

const MAX_VAULT_BENCHMARK_ITEMS = 12;

/**
 * @param {object} params
 * @param {string[]} params.payloadIds
 * @param {(id: string) => Promise<object>} params.getPayload
 * @param {string} params.ownerId
 * @param {CryptoKey} params.publicKey
 * @param {CryptoKey} params.privateKey
 * @param {(info: { index: number, total: number, label: string, completed?: number }) => void} [params.onProgress]
 */
export async function runHybridBenchmarkVault({
  payloadIds,
  getPayload,
  ownerId,
  publicKey,
  privateKey,
  onProgress,
}) {
  if (!payloadIds.length) {
    throw new Error('Select at least one Vault envelope.');
  }
  if (payloadIds.length > MAX_VAULT_BENCHMARK_ITEMS) {
    throw new Error(`Select at most ${MAX_VAULT_BENCHMARK_ITEMS} envelopes at once.`);
  }

  const results = [];
  const total = payloadIds.length;

  for (let index = 0; index < total; index += 1) {
    const payloadId = payloadIds[index];
    const envelope = await getPayload(payloadId);
    const label = envelope.metadata?.fileName || payloadId;
    onProgress?.({ index, total, label, completed: index });

    const row = await runHybridBenchmarkAtVaultEnvelope({
      envelope,
      ownerId,
      publicKey,
      privateKey,
    });
    results.push(row);
    onProgress?.({ index, total, label, completed: index + 1 });
  }

  return results;
}

export { MAX_VAULT_BENCHMARK_ITEMS };