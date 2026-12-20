import Alert from '../common/Alert';
import Button from '../common/Button';
import ScrollArea from '../common/ScrollArea';
import VaultDecryptResultCard from './VaultDecryptResultCard';

/**
 * @param {{
 *   results: import('../../utils/vaultBulkDecrypt').VaultBulkDecryptOutcome[],
 *   onClear: () => void,
 * }} props
 */
export default function VaultDecryptResultsList({ results, onClear }) {
  if (!results.length) return null;

  const ok = results.filter((item) => item.status === 'ok');
  const failed = results.filter((item) => item.status === 'error');

  return (
    <section className="mt-6 border-t border-border pt-6" aria-labelledby="vault-results-heading">
      <div className="rounded-xl border border-border bg-surface px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="vault-results-heading" className="text-base font-semibold text-foreground">
                Decrypted results
              </h3>
              {ok.length ? (
                <span className="rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-accent">
                  {ok.length} ready
                </span>
              ) : null}
              {failed.length ? (
                <span className="rounded-md border border-danger/40 bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger-foreground">
                  {failed.length} failed
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 max-w-prose text-xs leading-relaxed text-muted-foreground">
              Previews and downloads stay in browser memory until you clear results or leave the page.
            </p>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={onClear}>
            Clear results
          </Button>
        </div>
      </div>

      {failed.length ? (
        <div className="mt-4 space-y-2">
          {failed.map((item) => (
            <Alert key={item.payloadId} variant="failure" title={item.fileName}>
              {item.message}
            </Alert>
          ))}
        </div>
      ) : null}

      {ok.length ? (
        <ScrollArea className="mt-4" maxHeight="min(70vh, 42rem)" ariaLabel="Decrypted file previews">
          <div className="grid gap-4 pr-2 sm:grid-cols-2 xl:grid-cols-2">
            {ok.map((item) => (
              <VaultDecryptResultCard
                key={item.payloadId}
                payloadId={item.payloadId}
                fileName={item.fileName}
                mimeType={item.mimeType}
                bytes={item.bytes}
              />
            ))}
          </div>
        </ScrollArea>
      ) : null}
    </section>
  );
}