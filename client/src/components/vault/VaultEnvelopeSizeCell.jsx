import {
  formatVaultByteSize,
  vaultDeflateAeadInputSummary,
  vaultUsesDeflate,
} from '../../utils/vaultFile';

/**
 * Plaintext size plus optional DEFLATE / AEAD-input detail from envelope metadata.
 * @param {{ metadata?: { originalSize?: number, compressedSize?: number | null }, compact?: boolean, className?: string }} props
 */
export default function VaultEnvelopeSizeCell({ metadata, compact = false, className = '' }) {
  const original = metadata?.originalSize;
  const deflate = vaultUsesDeflate(metadata);
  const aeadSummary = vaultDeflateAeadInputSummary(metadata);

  if (compact) {
    if (!deflate) {
      return <span className={className}>{formatVaultByteSize(original)}</span>;
    }
    return (
      <span className={className}>
        {formatVaultByteSize(original)}
        <span className="text-subtle-foreground"> · DEFLATE </span>
        {aeadSummary}
      </span>
    );
  }

  return (
    <div className={`text-xs leading-snug ${className}`.trim()}>
      <p className="tabular-nums text-muted-foreground">
        <span className="text-subtle-foreground">Plain </span>
        {formatVaultByteSize(original)}
      </p>
      {deflate ? (
        <p className="mt-0.5 flex flex-wrap items-center gap-1 tabular-nums text-muted-foreground">
          <span className="rounded border border-border bg-card px-1 py-px text-[10px] font-medium uppercase tracking-wide text-subtle-foreground">
            DEFLATE
          </span>
          <span>
            <span className="text-subtle-foreground">AEAD input </span>
            {aeadSummary}
          </span>
        </p>
      ) : null}
    </div>
  );
}