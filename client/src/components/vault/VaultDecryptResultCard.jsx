import { Archive, FileAudio, FileCode, FileImage, FileSpreadsheet, FileText, Film } from 'lucide-react';
import Button from '../common/Button';
import { vaultMediaKind, vaultTypeLabel } from '../../constants/vaultFiles';
import { formatVaultByteSize } from '../../utils/vaultFile';
import { downloadBytes } from '../../utils/downloadBlob';
import VaultDecryptResult from './VaultDecryptResult';

function typeBadgeClass(kind) {
  switch (kind) {
    case 'image':
      return 'border-primary/35 bg-primary/10 text-accent';
    case 'video':
      return 'border-border bg-muted-surface text-foreground';
    case 'audio':
      return 'border-primary/25 bg-muted-surface text-foreground';
    case 'document':
      return 'border-border bg-card text-foreground';
    case 'archive':
      return 'border-border bg-surface text-muted-foreground';
    case 'code':
    case 'text':
      return 'border-border bg-card text-muted-foreground';
    default:
      return 'border-border bg-surface text-subtle-foreground';
  }
}

function TypeIcon({ kind }) {
  const className = 'size-3.5 shrink-0';
  if (kind === 'image') return <FileImage className={className} aria-hidden />;
  if (kind === 'video') return <Film className={className} aria-hidden />;
  if (kind === 'audio') return <FileAudio className={className} aria-hidden />;
  if (kind === 'document') return <FileSpreadsheet className={className} aria-hidden />;
  if (kind === 'archive') return <Archive className={className} aria-hidden />;
  if (kind === 'code') return <FileCode className={className} aria-hidden />;
  if (kind === 'text') return <FileText className={className} aria-hidden />;
  return <FileText className={className} aria-hidden />;
}

/**
 * @param {{
 *   payloadId: string,
 *   fileName: string,
 *   mimeType: string,
 *   bytes: Uint8Array,
 * }} props
 */
export default function VaultDecryptResultCard({ fileName, mimeType, bytes, payloadId }) {
  const kind = vaultMediaKind(mimeType);
  const label = vaultTypeLabel(mimeType);
  const sizeLabel = formatVaultByteSize(bytes.byteLength);

  function handleDownload() {
    downloadBytes(bytes, fileName || 'download', mimeType);
  }

  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card"
      data-payload-id={payloadId}
    >
      <header className="flex items-start gap-3 border-b border-border px-4 py-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${typeBadgeClass(kind)}`}
        >
          <TypeIcon kind={kind} />
          {label}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-sm font-medium text-foreground" title={fileName}>
            {fileName}
          </p>
          <p className="mt-0.5 text-xs text-subtle-foreground">{sizeLabel} plaintext</p>
        </div>
        <Button type="button" size="sm" variant="secondary" onClick={handleDownload}>
          Download
        </Button>
      </header>
      <div className="flex min-h-48 flex-1 flex-col bg-muted-surface/40 p-4">
        <VaultDecryptResult embedded bytes={bytes} mimeType={mimeType} fileName={fileName} />
      </div>
    </article>
  );
}