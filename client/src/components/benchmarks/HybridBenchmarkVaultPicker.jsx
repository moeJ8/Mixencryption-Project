import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../common/Button';
import Spinner from '../common/Spinner';
import { vaultPipelineShortLabel } from '../../utils/crypto/pipelines';
import VaultEnvelopeSizeCell from '../vault/VaultEnvelopeSizeCell';
import { MAX_VAULT_BENCHMARK_ITEMS } from '../../utils/crypto/hybridBenchmarks';

const labelClass = 'text-xs font-medium text-subtle-foreground';

/**
 * @typedef {{ id: string, pipeline?: string, metadata?: { fileName?: string, originalSize?: number, compressedSize?: number | null } }} VaultListItem
 */

/**
 * @param {object} props
 * @param {VaultListItem[]} props.items
 * @param {boolean} props.loading
 * @param {string} [props.loadError]
 * @param {Set<string>} props.selectedIds
 * @param {(id: string) => void} props.onToggle
 * @param {() => void} props.onSelectAll
 * @param {() => void} props.onClearAll
 * @param {boolean} props.disabled
 */
export default function HybridBenchmarkVaultPicker({
  items,
  loading,
  loadError,
  selectedIds,
  onToggle,
  onSelectAll,
  onClearAll,
  disabled,
}) {
  const selectedCount = selectedIds.size;
  const atCap = selectedCount >= MAX_VAULT_BENCHMARK_ITEMS;

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-8 text-sm text-muted-foreground">
        <Spinner />
        Loading Vault envelopes…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-danger-foreground">
        {loadError}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-surface px-4 py-8 text-center">
        <p className="text-sm text-muted-foreground">No envelopes in your Vault yet.</p>
        <Link
          to="/workspace"
          className="mt-2 inline-block text-sm text-accent underline-offset-2 hover:underline"
        >
          Encrypt something in Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className={labelClass}>Vault envelopes</span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {selectedCount} selected (max {MAX_VAULT_BENCHMARK_ITEMS})
          </span>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onSelectAll}>
            All
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onClearAll}>
            None
          </Button>
        </div>
      </div>
      <ul className="max-h-64 divide-y divide-border overflow-y-auto">
        {items.map((item) => {
          const active = selectedIds.has(item.id);
          const name = item.metadata?.fileName || item.id;
          const toggleDisabled = disabled || (!active && atCap);
          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={toggleDisabled}
                aria-pressed={active}
                onClick={() => onToggle(item.id)}
                className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors ${
                  active ? 'bg-primary/10' : 'hover:bg-muted-surface'
                } ${toggleDisabled && !active ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                <span
                  className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${
                    active ? 'border-primary bg-primary' : 'border-border bg-card'
                  }`}
                  aria-hidden
                >
                  {active ? (
                    <Check className="size-2.5 text-primary-foreground" strokeWidth={3} aria-hidden />
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-foreground" title={name}>
                    {name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <VaultEnvelopeSizeCell metadata={item.metadata} compact className="text-muted-foreground" />
                    <span className="text-subtle-foreground"> · </span>
                    {vaultPipelineShortLabel(item.pipeline)}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-border px-3 py-2 text-xs text-subtle-foreground">
        Downloads each envelope once, then times local decrypt + re-encrypt round-trips. Vault data is not
        modified.
      </p>
    </div>
  );
}