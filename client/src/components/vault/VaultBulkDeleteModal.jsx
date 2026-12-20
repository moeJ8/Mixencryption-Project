import Modal from '../common/Modal';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';

/**
 * @param {{
 *   open: boolean,
 *   running: boolean,
 *   percent: number,
 *   completed: number,
 *   total: number,
 *   currentFileName: string,
 *   onClose: () => void,
 * }} props
 */
export default function VaultBulkDeleteModal({
  open,
  running,
  percent,
  completed,
  total,
  currentFileName,
  onClose,
}) {
  const done = !running && completed >= total && total > 0;

  return (
    <Modal
      open={open}
      onClose={running ? () => {} : onClose}
      title="Deleting envelopes"
      description={
        running ? 'Removing encrypted envelopes from the server.' : 'Delete finished.'
      }
      maxWidthClass="max-w-lg"
      labelledById="vault-bulk-delete-title"
      scrollAriaLabel="Delete progress"
      footer={
        <div className="modal-footer-actions">
          <Button type="button" variant="primary" disabled={running} onClick={onClose}>
            {done ? 'Done' : 'Close'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-foreground">
          <span className="font-mono text-2xl font-semibold tabular-nums text-primary">{percent}%</span>
          <span className="ml-2 text-muted-foreground">
            ({completed} of {total})
          </span>
        </p>

        <ProgressBar
          value={percent}
          label="Vault bulk delete progress"
          striped
          animated={running}
        />

        <p className="text-xs text-muted-foreground">
          {running ? (
            <>
              Deleting{' '}
              <span className="font-medium text-foreground">{currentFileName || '…'}</span>
            </>
          ) : (
            <>Selected envelopes have been removed from your Vault.</>
          )}
        </p>
      </div>
    </Modal>
  );
}