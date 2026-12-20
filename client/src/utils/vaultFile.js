import {
  MAX_VAULT_PLAINTEXT_BYTES,
  WORKSPACE_FILE_HINT,
  fileMatchesWorkspaceCategory,
  inferMimeFromFileName,
  isAllowedVaultMime,
} from '../constants/vaultFiles';

export function formatDecryptThroughput(bytesPerSec) {
  const rate = Number(bytesPerSec);
  if (!Number.isFinite(rate) || rate <= 0) return null;
  if (rate < 1024) return `${rate.toFixed(0)} B/s`;
  if (rate < 1024 * 1024) return `${(rate / 1024).toFixed(1)} KiB/s`;
  return `${(rate / (1024 * 1024)).toFixed(2)} MiB/s`;
}

export function formatVaultByteSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

/** @param {{ originalSize?: number, compressedSize?: number | null } | undefined} metadata */
export function vaultUsesDeflate(metadata) {
  return metadata?.compressedSize != null;
}

/**
 * Change from plaintext to DEFLATE output before AEAD, as a signed percent string.
 * @param {{ originalSize?: number, compressedSize?: number | null } | undefined} metadata
 * @returns {string | null}
 */
export function vaultDeflateDeltaLabel(metadata) {
  const original = metadata?.originalSize;
  const compressed = metadata?.compressedSize;
  if (original == null || compressed == null || original <= 0) return null;
  const pct = Math.round(((compressed - original) / original) * 100);
  if (pct === 0) return '0%';
  if (pct > 0) return `+${pct}%`;
  return `${pct}%`;
}

/**
 * @param {{ originalSize?: number, compressedSize?: number | null } | undefined} metadata
 * @returns {string | null}
 */
export function vaultDeflateAeadInputSummary(metadata) {
  if (!vaultUsesDeflate(metadata)) return null;
  const compressed = metadata.compressedSize;
  const delta = vaultDeflateDeltaLabel(metadata);
  const sizePart = formatVaultByteSize(compressed);
  return delta ? `${sizePart} (${delta} vs plain)` : sizePart;
}

export function resolveFileMime(file) {
  const fromType = (file?.type || '').trim().toLowerCase();
  if (isAllowedVaultMime(fromType)) return fromType;
  const inferred = inferMimeFromFileName(file?.name);
  if (isAllowedVaultMime(inferred)) return inferred;
  return fromType || inferred || '';
}

/**
 * @param {File} file
 * @param {string} [categoryId] WORKSPACE_FILE_CATEGORIES id
 * @throws {Error} user-facing message
 */
export function validateWorkspaceFile(file, categoryId = 'all') {
  if (!file || typeof file.size !== 'number') {
    throw new Error('Choose an image or video file.');
  }
  if (file.size === 0) {
    throw new Error('File is empty.');
  }
  if (file.size > MAX_VAULT_PLAINTEXT_BYTES) {
    throw new Error(`File is too large. Max ${formatVaultByteSize(MAX_VAULT_PLAINTEXT_BYTES)}.`);
  }
  const mime = resolveFileMime(file);
  if (!isAllowedVaultMime(mime)) {
    throw new Error(`Unsupported file type. ${WORKSPACE_FILE_HINT}`);
  }
  if (!fileMatchesWorkspaceCategory(file, categoryId)) {
    throw new Error('That file does not match the selected category filter. Choose another filter or pick a matching file.');
  }
  return mime;
}

/**
 * @param {File} file
 * @returns {Promise<Uint8Array>}
 */
export function readFileAsUint8Array(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (!(result instanceof ArrayBuffer)) {
        reject(new Error('Could not read file.'));
        return;
      }
      resolve(new Uint8Array(result));
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsArrayBuffer(file);
  });
}

/** Rough base64 length for a byte buffer (no padding detail needed for cap checks). */
export function estimateBase64CharLength(byteLength) {
  return Math.ceil(byteLength / 3) * 4;
}