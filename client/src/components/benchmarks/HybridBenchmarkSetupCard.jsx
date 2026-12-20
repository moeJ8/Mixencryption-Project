import Button from '../common/Button';
import Card from '../common/Card';
import { CheckboxField } from '../common/Checkbox';
import Select from '../common/Select';
import HybridBenchmarkSizeLadder from './HybridBenchmarkSizeLadder';
import HybridBenchmarkVaultPicker from './HybridBenchmarkVaultPicker';

const labelClass = 'mb-1 block text-xs font-medium text-subtle-foreground';

/** @typedef {'ladder' | 'vault'} BenchmarkMode */

/**
 * @param {object} props
 * @param {BenchmarkMode} props.mode
 * @param {(mode: BenchmarkMode) => void} props.onModeChange
 * @param {string} props.pipelineId
 * @param {(id: string) => void} props.onPipelineChange
 * @param {{ value: string, label: string, disabled?: boolean, title?: string }[]} props.pipelineOptions
 * @param {string} [props.pipelineDescription]
 * @param {{ label: string, bytes: number }[]} props.sizeOptions
 * @param {Set<string>} props.selectedLabels
 * @param {(label: string) => void} props.onToggleSize
 * @param {() => void} props.onSelectAllSizes
 * @param {() => void} props.onClearSizes
 * @param {import('./HybridBenchmarkVaultPicker').VaultListItem[] | { id: string, pipeline?: string, metadata?: object }[]} props.vaultItems
 * @param {boolean} props.vaultLoading
 * @param {string} [props.vaultLoadError]
 * @param {Set<string>} props.selectedVaultIds
 * @param {(id: string) => void} props.onToggleVault
 * @param {() => void} props.onSelectAllVault
 * @param {() => void} props.onClearVault
 * @param {boolean} props.running
 * @param {boolean} props.runDisabled
 * @param {() => void} props.onRun
 * @param {boolean} [props.vaultChaChaBlocked]
 * @param {boolean} [props.vaultChaChaPending]
 * @param {boolean} props.compressBeforeEncrypt
 * @param {(value: boolean) => void} props.onCompressBeforeEncryptChange
 * @param {boolean} props.deflateReady
 */
export default function HybridBenchmarkSetupCard({
  mode,
  onModeChange,
  pipelineId,
  onPipelineChange,
  pipelineOptions,
  pipelineDescription,
  sizeOptions,
  selectedLabels,
  onToggleSize,
  onSelectAllSizes,
  onClearSizes,
  vaultItems,
  vaultLoading,
  vaultLoadError,
  selectedVaultIds,
  onToggleVault,
  onSelectAllVault,
  onClearVault,
  running,
  runDisabled,
  onRun,
  vaultChaChaBlocked = false,
  vaultChaChaPending = false,
  compressBeforeEncrypt,
  onCompressBeforeEncryptChange,
  deflateReady,
}) {
  const ladderActive = mode === 'ladder';

  return (
    <Card title="Run setup" className="flex h-full flex-col">
      <div className="mb-5">
        <span className={labelClass}>Benchmark mode</span>
        <div className="mt-1 flex rounded-lg border border-border bg-surface p-1">
          <button
            type="button"
            disabled={running}
            aria-pressed={ladderActive}
            onClick={() => onModeChange('ladder')}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              ladderActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Payload ladder
          </button>
          <button
            type="button"
            disabled={running}
            aria-pressed={!ladderActive}
            onClick={() => onModeChange('vault')}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              !ladderActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Vault envelopes
          </button>
        </div>
      </div>

      <div className="space-y-5">
        {ladderActive ? (
          <div>
            <Select
              id="bench-pipeline"
              label="Vault pipeline"
              labelClassName={labelClass}
              value={pipelineId}
              onChange={onPipelineChange}
              options={pipelineOptions}
            />
            {pipelineDescription ? (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{pipelineDescription}</p>
            ) : null}
            <CheckboxField
              id="bench-deflate"
              className="mt-4"
              disabled={running || !deflateReady}
              checked={compressBeforeEncrypt}
              onChange={onCompressBeforeEncryptChange}
              label="DEFLATE before encrypt"
              description={`Ladder data is random bytes (hard to compress). Use DEFLATE to time the step; use Workspace files or Vault for real size wins. Vault mode follows each envelope's stored compression flag.${
                !deflateReady ? ' Not supported in this browser.' : ''
              }`}
            />
          </div>
        ) : (
          <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
            <p>Pipeline and size come from each envelope (see labels in the list).</p>
            {vaultChaChaPending ? (
              <p className="text-warning-foreground">Checking ChaCha20-Poly1305 support…</p>
            ) : null}
            {vaultChaChaBlocked ? (
              <p className="text-danger-foreground">
                A selected envelope uses ChaCha, which this browser cannot run. Use AES-GCM envelopes
                or try Chrome or Edge.
              </p>
            ) : null}
          </div>
        )}

        {ladderActive ? (
          <HybridBenchmarkSizeLadder
            sizeOptions={sizeOptions}
            selectedLabels={selectedLabels}
            onToggleSize={onToggleSize}
            onSelectAll={onSelectAllSizes}
            onClearAll={onClearSizes}
            disabled={running}
          />
        ) : (
          <HybridBenchmarkVaultPicker
            items={vaultItems}
            loading={vaultLoading}
            loadError={vaultLoadError}
            selectedIds={selectedVaultIds}
            onToggle={onToggleVault}
            onSelectAll={onSelectAllVault}
            onClearAll={onClearVault}
            disabled={running}
          />
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
        <Button type="button" className="sm:min-w-40" disabled={runDisabled || running} onClick={onRun}>
          {running ? 'Running…' : 'Run benchmark'}
        </Button>
        <p className="text-xs text-subtle-foreground">
          {ladderActive
            ? 'Warmup plus median samples per size. Large runs may take a few minutes.'
            : 'Fetches selected envelopes once, then times local round-trips on decrypted bytes.'}
        </p>
      </div>
    </Card>
  );
}