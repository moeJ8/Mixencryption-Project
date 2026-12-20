import Modal from '../common/Modal';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';
import { formatVaultByteSize } from '../../utils/vaultFile';

const STEPS_PER_FILE = 4;

/**
 * @param {number} completedFiles Fully saved files in this run
 * @param {number} totalFiles
 * @param {number} activeStep 0..3 during current file, -1 between/after
 */
export function workspaceEncryptPercent(completedFiles, totalFiles, activeStep) {
  if (totalFiles <= 0) return 0;
  const inFile =
    activeStep >= 0 ? (activeStep + 1) / STEPS_PER_FILE : completedFiles >= totalFiles ? 1 : 0;
  const raw = ((completedFiles + inFile) / totalFiles) * 100;
  return Math.min(100, Math.round(raw));
}

/**
 * @param {{
 *   open: boolean,
 *   running: boolean,
 *   percent: number,
 *   completed: number,
 *   total: number,
 *   currentFileName: string,
 *   currentStepLabel: string,
 *   bytesEncryptedTotal: number,
 *   elapsedMs: number,
 *   onClose: () => void,
 * }} props
 */
export default function WorkspaceBulkEncryptModal({
  open,
  running,
  percent,
  completed,
  total,
  currentFileName,
  currentStepLabel,
  bytesEncryptedTotal,
  elapsedMs,
  onClose,
}) {
  const done = !running && completed >= total && total > 0;

  return (
    <Modal
      open={open}
      onClose={running ? () => {} : onClose}
      title={total === 1 ? 'Encrypting envelope' : 'Encrypting files'}
      description={
        running
          ? 'Encryption runs locally in your browser. Do not close this tab.'
          : total === 1
            ? 'Envelope saved to Vault.'
            : 'Encryption finished.'
      }
      maxWidthClass="max-w-lg"
      labelledById="workspace-bulk-encrypt-title"
      scrollAriaLabel="Encrypt progress"
      footer={
        <div className="modal-footer-actions">
          <Button type="button" variant="primary" disabled={running} onClick={onClose}>
            {done ? 'Done' : 'Close'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm text-foreground">
            <span className="font-mono text-2xl font-semibold tabular-nums text-primary">{percent}%</span>
            <span className="ml-2 text-muted-foreground">
              ({completed} of {total} saved)
            </span>
          </p>
          {bytesEncryptedTotal > 0 ? (
            <p className="text-xs text-muted-foreground">
              <span className="font-mono tabular-nums text-foreground">
                {formatVaultByteSize(bytesEncryptedTotal)}
              </span>
              <span className="text-subtle-foreground"> plaintext queued</span>
            </p>
          ) : null}
        </div>

        <ProgressBar
          value={percent}
          label="Workspace bulk encrypt progress"
          striped
          animated={running}
        />

        <div className="rounded-lg border border-border bg-surface px-3 py-2.5 text-xs">
          {running ? (
            <>
              <p className="text-muted-foreground">
                File{' '}
                <span className="font-mono font-medium text-foreground">
                  {currentFileName || '…'}
                </span>
              </p>
              <p className="mt-1 text-subtle-foreground">
                Step: <span className="text-foreground">{currentStepLabel || 'Starting…'}</span>
              </p>
            </>
          ) : done ? (
            <p className="text-muted-foreground">
              Finished in <span className="font-mono text-foreground">{(elapsedMs / 1000).toFixed(1)} s</span>.
              Envelope previews are in Pipeline status.
            </p>
          ) : (
            <p className="text-muted-foreground">Waiting to finish…</p>
          )}
        </div>
      </div>
    </Modal>
  );
}