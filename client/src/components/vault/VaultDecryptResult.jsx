import { useEffect, useState } from 'react';
import Button from '../common/Button';
import {
  inferMimeFromFileName,
  vaultKindUsesTextPreview,
  vaultMediaKind,
} from '../../constants/vaultFiles';
import { downloadBytes } from '../../utils/downloadBlob';
import { bytesToUtf8 } from '../../utils/crypto/encoding';

function previewMimeType(mimeType, fileName) {
  const trimmed = (mimeType || '').trim();
  if (trimmed && trimmed !== 'application/octet-stream') return trimmed;
  const inferred = inferMimeFromFileName(fileName);
  return inferred || trimmed || 'application/octet-stream';
}

function downloadOnlyMessage(kind) {
  if (kind === 'document') {
    return 'Open the downloaded file in Word, Excel, Acrobat, or another app. Inline preview is not available for office documents and PDFs in the Vault.';
  }
  if (kind === 'archive') {
    return 'Extract the archive after download. Inline preview is not available for compressed files.';
  }
  return 'Preview is not available for this type. Use Download to save the file.';
}

/**
 * @param {{
 *   bytes: Uint8Array,
 *   mimeType: string,
 *   fileName: string,
 *   compact?: boolean,
 *   embedded?: boolean,
 * }} props
 */
export default function VaultDecryptResult({
  bytes,
  mimeType,
  fileName,
  compact = false,
  embedded = false,
}) {
  const kind = vaultMediaKind(mimeType);
  const usesBlobPreview = kind === 'image' || kind === 'video' || kind === 'audio';
  const [mediaUrl, setMediaUrl] = useState(null);
  const [mediaError, setMediaError] = useState(false);

  useEffect(() => {
    setMediaError(false);
    if (!usesBlobPreview) {
      setMediaUrl(null);
      return undefined;
    }

    const type = previewMimeType(mimeType, fileName);
    const blob = new Blob([bytes.slice()], { type });
    const url = URL.createObjectURL(blob);
    setMediaUrl(url);

    return () => {
      URL.revokeObjectURL(url);
      setMediaUrl(null);
    };
  }, [bytes, mimeType, fileName, kind, usesBlobPreview]);

  const textValue = vaultKindUsesTextPreview(kind) ? bytesToUtf8(bytes) : '';

  function handleDownload() {
    downloadBytes(bytes, fileName || 'download', mimeType);
  }

  const showToolbar = !embedded && !compact;
  const rootClass = embedded
    ? 'flex min-h-0 flex-1 flex-col'
    : compact
      ? 'space-y-3'
      : 'mt-4 space-y-3';
  const previewFrame =
    'flex flex-1 items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-2';
  const mediaClass = embedded
    ? 'max-h-56 w-full object-contain'
    : 'max-h-80 max-w-full rounded-lg border border-border object-contain';
  const avClass = embedded
    ? 'w-full max-w-full rounded-lg border border-border bg-background'
    : 'w-full max-w-full rounded-lg border border-border bg-background';

  return (
    <div className={rootClass}>
      {showToolbar ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <p className="mr-auto text-xs font-medium text-subtle-foreground">
            Decrypted payload (memory only)
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={handleDownload}>
            Download
          </Button>
        </div>
      ) : null}

      {compact && !embedded ? (
        <div className="flex justify-end">
          <Button type="button" size="sm" variant="secondary" onClick={handleDownload}>
            Download
          </Button>
        </div>
      ) : null}

      {vaultKindUsesTextPreview(kind) ? (
        <textarea
          id={embedded ? undefined : 'vault-plaintext'}
          readOnly
          rows={embedded ? 5 : compact ? 4 : 6}
          value={textValue}
          className={`w-full resize-none rounded-lg border border-input-border bg-input px-3 py-2 font-mono text-sm text-foreground ${
            embedded ? 'min-h-36 flex-1' : ''
          }`}
        />
      ) : null}

      {kind === 'image' && mediaUrl ? (
        <div className={embedded ? previewFrame : ''}>
          <img src={mediaUrl} alt={fileName || 'Decrypted image'} className={mediaClass} />
        </div>
      ) : null}

      {kind === 'video' && mediaUrl ? (
        <div className={`space-y-2 ${embedded ? previewFrame : ''}`}>
          <video
            key={mediaUrl}
            src={mediaUrl}
            controls
            playsInline
            preload="metadata"
            className={`max-h-56 ${avClass}`}
            onError={() => setMediaError(true)}
          />
          {mediaError ? (
            <p className="text-xs text-muted-foreground">
              This browser cannot play the video inline. Use Download and open the file locally.
            </p>
          ) : null}
        </div>
      ) : null}

      {kind === 'audio' && mediaUrl ? (
        <div className={`space-y-2 ${embedded ? previewFrame : ''}`}>
          <audio
            key={mediaUrl}
            src={mediaUrl}
            controls
            preload="metadata"
            className={avClass}
            onError={() => setMediaError(true)}
          />
          {mediaError ? (
            <p className="text-xs text-muted-foreground">
              This browser cannot play the audio inline. Use Download and open the file locally.
            </p>
          ) : null}
        </div>
      ) : null}

      {kind === 'document' || kind === 'archive' || kind === 'binary' ? (
        <p className="text-sm text-muted-foreground">{downloadOnlyMessage(kind)}</p>
      ) : null}
    </div>
  );
}