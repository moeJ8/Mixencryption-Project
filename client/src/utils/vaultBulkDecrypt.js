import { openEnvelopeToBytes } from './crypto/envelope';
import { GENERIC_DECRYPT_MESSAGE } from './crypto/errors';

/**
 * @typedef {{ status: 'ok', payloadId: string, fileName: string, mimeType: string, bytes: Uint8Array } | { status: 'error', payloadId: string, fileName: string, message: string }} VaultBulkDecryptOutcome
 */

/**
 * @param {string[]} payloadIds
 * @param {{
 *   privateKey: CryptoKey,
 *   ownerId: string,
 *   getPayload: (id: string) => Promise<object>,
 *   recordCryptoEvent?: (action: string, status: string, details: string) => Promise<void>,
 *   onProgress?: (info: {
 *     completed: number,
 *     total: number,
 *     percent: number,
 *     fileName: string,
 *     bytesDecryptedTotal: number,
 *     elapsedMs: number,
 *   }) => void,
 * }} deps
 * @returns {Promise<VaultBulkDecryptOutcome[]>}
 */
export async function decryptVaultEnvelopes(payloadIds, deps) {
  const { privateKey, ownerId, getPayload, recordCryptoEvent, onProgress } = deps;
  const total = payloadIds.length;
  const outcomes = [];
  const startedAt = performance.now();
  let bytesDecryptedTotal = 0;

  function reportProgress(completed, fileName) {
    onProgress?.({
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      fileName,
      bytesDecryptedTotal,
      elapsedMs: Math.max(0, performance.now() - startedAt),
    });
  }

  for (let index = 0; index < total; index += 1) {
    const payloadId = payloadIds[index];
    let fileName = payloadId;

    try {
      const envelope = await getPayload(payloadId);
      fileName = envelope.metadata?.fileName || fileName;
      reportProgress(index, fileName);

      const aadMeta = {
        ownerId,
        fileName: envelope.metadata.fileName,
        originalSize: envelope.metadata.originalSize,
      };
      const bytes = await openEnvelopeToBytes(envelope, privateKey, aadMeta);
      if (recordCryptoEvent) {
        await recordCryptoEvent('DECRYPT_PAYLOAD', 'SUCCESS', `payloadId=${payloadId}`);
      }
      const plainSize = envelope.metadata?.originalSize ?? bytes.byteLength;
      bytesDecryptedTotal += plainSize;
      outcomes.push({
        status: 'ok',
        payloadId,
        fileName,
        mimeType: envelope.metadata.mimeType,
        bytes,
      });
    } catch (err) {
      const message =
        err?.message === GENERIC_DECRYPT_MESSAGE
          ? GENERIC_DECRYPT_MESSAGE
          : err?.message || 'Decrypt failed.';
      outcomes.push({
        status: 'error',
        payloadId,
        fileName,
        message,
      });
    }

    reportProgress(index + 1, fileName);
  }

  return outcomes;
}