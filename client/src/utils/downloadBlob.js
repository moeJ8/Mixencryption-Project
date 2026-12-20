/**
 * @param {Uint8Array} bytes
 * @param {string} fileName
 * @param {string} mimeType
 */
export function downloadBytes(bytes, fileName, mimeType) {
  const blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName || 'download';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * @param {string} fileName
 */
export function envelopeJsonDownloadName(fileName) {
  const base = String(fileName || 'envelope')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ');
  const withoutExt = base.replace(/\.[^.]+$/, '') || base;
  return `${withoutExt || 'envelope'}.envelope.json`;
}

/**
 * @param {object} data JSON-serializable envelope (POST /api/payloads body)
 * @param {string} fileName Download file name
 */
export function downloadJson(data, fileName) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName || 'envelope.json';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}