import Button from '../common/Button';
import ScrollArea from '../common/ScrollArea';
import VaultEnvelopeSizeCell from '../vault/VaultEnvelopeSizeCell';
import { downloadJson, envelopeJsonDownloadName } from '../../utils/downloadBlob';

/** Max height for saved-envelope list (forces in-panel scroll + themed scrollbar). */
const ENVELOPE_LIST_MAX_HEIGHT = '20rem';

/**
 * @typedef {{ fileName: string, metadata: object, preview: object, envelope: object }} WorkspaceEncryptResult
 */

/**
 * @param {{ results: WorkspaceEncryptResult[] }} props
 */
export default function WorkspaceEncryptResultsList({ results }) {
  if (!results.length) return null;

  return (
    <section className="mt-4 min-h-0 border-t border-border pt-4" aria-labelledby="ws-saved-envelopes-heading">
      <h3 id="ws-saved-envelopes-heading" className="text-xs font-medium text-foreground">
        Saved envelopes ({results.length})
      </h3>
      <ScrollArea
        className="mt-3 rounded-lg border border-border bg-surface p-2"
        maxHeight={ENVELOPE_LIST_MAX_HEIGHT}
        ariaLabel="Saved envelope previews"
      >
        <ul className="space-y-3 pr-1">
          {results.map((row, index) => (
            <li
              key={`${row.fileName}-${index}`}
              className="rounded-lg border border-border bg-card p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p
                  className="min-w-0 flex-1 truncate font-mono text-xs font-medium text-foreground"
                  title={row.fileName}
                >
                  {row.fileName}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadJson(row.envelope, envelopeJsonDownloadName(row.fileName))
                  }
                >
                  Download JSON
                </Button>
              </div>
              <VaultEnvelopeSizeCell metadata={row.metadata} className="mt-2" />
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer font-medium text-foreground">Envelope preview</summary>
                <ScrollArea
                  maxHeight="8rem"
                  className="mt-2 rounded-md border border-border bg-surface p-2"
                  ariaLabel={`Preview for ${row.fileName}`}
                >
                  <pre className="whitespace-pre-wrap break-all font-mono text-muted-foreground">
                    {JSON.stringify(row.preview, null, 2)}
                  </pre>
                </ScrollArea>
              </details>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </section>
  );
}