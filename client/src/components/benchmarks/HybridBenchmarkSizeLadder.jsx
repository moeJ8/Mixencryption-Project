import { Check } from 'lucide-react';
import Button from '../common/Button';
import { formatVaultByteSize } from '../../utils/vaultFile';

const labelClass = 'text-xs font-medium text-subtle-foreground';

/**
 * @param {object} props
 * @param {{ label: string, bytes: number }[]} props.sizeOptions
 * @param {Set<string>} props.selectedLabels
 * @param {(label: string) => void} props.onToggleSize
 * @param {() => void} props.onSelectAll
 * @param {() => void} props.onClearAll
 * @param {boolean} props.disabled
 */
export default function HybridBenchmarkSizeLadder({
  sizeOptions,
  selectedLabels,
  onToggleSize,
  onSelectAll,
  onClearAll,
  disabled,
}) {
  const selectedCount = selectedLabels.size;

  return (
    <div className="rounded-lg border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className={labelClass}>Payload ladder</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {selectedCount} of {sizeOptions.length} selected
          </span>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onSelectAll}>
            All
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onClearAll}>
            None
          </Button>
        </div>
      </div>
      <ul className="divide-y divide-border">
        {sizeOptions.map((item) => {
          const active = selectedLabels.has(item.label);
          return (
            <li key={item.label}>
              <button
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onToggleSize(item.label)}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                  active ? 'bg-primary/10' : 'hover:bg-muted-surface'
                }`}
              >
                <span
                  className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                    active ? 'border-primary bg-primary' : 'border-border bg-card'
                  }`}
                  aria-hidden
                >
                  {active ? (
                    <Check className="size-2.5 text-primary-foreground" strokeWidth={3} aria-hidden />
                  ) : null}
                </span>
                <span className="min-w-16 font-mono text-sm text-foreground">{item.label}</span>
                <span className="text-xs text-muted-foreground">{formatVaultByteSize(item.bytes)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}