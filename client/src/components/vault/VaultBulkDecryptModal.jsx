import Modal from '../common/Modal';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';
import { formatDecryptThroughput, formatVaultByteSize } from '../../utils/vaultFile';

function speedStats({ completed, elapsedMs, bytesDecryptedTotal }) {
  const seconds = elapsedMs / 1000;
  if (!Number.isFinite(seconds) || seconds <= 0 || completed <= 0) {
    return null;
  }
  const throughput =
    bytesDecryptedTotal > 0 ? formatDecryptThroughput(bytesDecryptedTotal / seconds) : null;
  const itemsPerSec = completed / seconds;
  const secPerItem = seconds / completed;
  const itemsLabel =
    itemsPerSec >= 1
      ? `${itemsPerSec.toFixed(1)} envelopes/s`
      : `${secPerItem.toFixed(1)} s/envelope`;

  return { throughput, itemsLabel, bytesDecryptedTotal };
}

/**
 * @param {{
 *   open: boolean,
 *   running: boolean,
 *   percent: number,
 *   completed: number,
 *   total: number,
 *   currentFileName: string,
 *   bytesDecryptedTotal: number,
 *   elapsedMs: number,
 *   onClose: () => void,
 * }} props
 */
export default function VaultBulkDecryptModal({
  open,
  running,
  percent,
  completed,
  total,
  currentFileName,
  bytesDecryptedTotal,
  elapsedMs,
  onClose,
}) {
  const done = !running && completed >= total && total > 0;
  const stats = speedStats({ completed, elapsedMs, bytesDecryptedTotal });

  return (
    <Modal
      open={open}
      onClose={running ? () => {} : onClose}
      title="Decrypting envelopes"
      description={
        running
          ? 'Decrypt runs locally in your browser. Do not close this tab.'
          : 'Decryption finished.'
      }
      maxWidthClass="max-w-lg"
      labelledById="vault-bulk-decrypt-title"
      scrollAriaLabel="Decrypt progress"
      footer={
        <div className="modal-footer-actions">
          <Button type="button" variant="primary" disabled={running} onClick={onClose}>
            {done ? 'View results' : 'Close'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-foreground">
            <span className="font-mono text-2xl font-semibold tabular-nums text-primary">{percent}%</span>
            <span className="ml-2 text-muted-foreground">
              ({completed} of {total})
            </span>
          </p>
          {stats ? (
            <div className="text-right text-xs text-muted-foreground">
              {stats.throughput ? (
                <p>
                  <span className="text-subtle-foreground">Speed: </span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {stats.throughput}
                  </span>
                  <span className="text-subtle-foreground"> plaintext</span>
                </p>
              ) : null}
              <p className={stats.throughput ? 'mt-0.5' : ''}>
                <span className="font-mono tabular-nums text-foreground">{stats.itemsLabel}</span>
                {stats.bytesDecryptedTotal > 0 ? (
                  <span className="text-subtle-foreground">
                    {' '}
                    · {formatVaultByteSize(stats.bytesDecryptedTotal)} decrypted
                  </span>
                ) : null}
              </p>
            </div>
          ) : running ? (
            <p className="text-xs text-subtle-foreground">Measuring speed…</p>
          ) : null}
        </div>

        <ProgressBar
          value={percent}
          label="Vault bulk decrypt progress"
          striped
          animated={running}
        />

        <p className="text-xs text-muted-foreground">
          {running ? (
            <>
              Working on{' '}
              <span className="font-medium text-foreground">{currentFileName || '…'}</span>
            </>
          ) : stats ? (
            <>
              Finished in {(elapsedMs / 1000).toFixed(1)} s
              {stats.throughput ? (
                <>
                  {' '}
                  at <span className="font-mono text-foreground">{stats.throughput}</span> average
                </>
              ) : null}
              .
            </>
          ) : (
            <>All selected envelopes have been processed.</>
          )}
        </p>
      </div>
    </Modal>
  );
}