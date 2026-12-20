import Modal from '../common/Modal';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';
import { formatLabDuration } from '../../utils/crypto/formatLabDuration';

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {boolean} props.running
 * @param {number} props.percent
 * @param {number} props.completed
 * @param {number} props.total
 * @param {string} props.currentLabel
 * @param {number} props.elapsedMs
 * @param {() => void} props.onClose
 */
export default function HybridBenchmarkRunModal({
  open,
  running,
  percent,
  completed,
  total,
  currentLabel,
  elapsedMs,
  onClose,
}) {
  const done = !running && completed >= total && total > 0;
  const elapsedSec = elapsedMs / 1000;

  return (
    <Modal
      open={open}
      onClose={running ? () => {} : onClose}
      title="Running hybrid benchmark"
      description={
        running
          ? 'Timing runs locally in your browser. Do not close this tab.'
          : 'Benchmark finished.'
      }
      maxWidthClass="max-w-lg"
      labelledById="hybrid-bench-run-title"
      scrollAriaLabel="Benchmark progress"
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
          <p className="text-xs text-muted-foreground">
            <span className="text-subtle-foreground">Elapsed: </span>
            <span className="font-mono font-medium tabular-nums text-foreground">
              {formatLabDuration(elapsedSec)}
            </span>
          </p>
        </div>

        <ProgressBar
          value={percent}
          label="Hybrid benchmark progress"
          striped
          animated={running}
        />

        <p className="text-xs text-muted-foreground">
          {running ? (
            <>
              Benchmarking{' '}
              <span className="font-medium text-foreground">{currentLabel || '…'}</span>
            </>
          ) : done ? (
            <>Finished in {elapsedSec.toFixed(1)} s.</>
          ) : (
            <>Benchmark run complete.</>
          )}
        </p>
      </div>
    </Modal>
  );
}