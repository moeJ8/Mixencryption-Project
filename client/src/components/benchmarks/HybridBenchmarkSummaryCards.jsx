import { formatLabDuration } from '../../utils/crypto/formatLabDuration';
import { vaultPipelineShortLabel } from '../../utils/crypto/pipelines';

/**
 * @param {{ results: import('../../utils/crypto/hybridBenchmarks').HybridBenchmarkSizeResult[] }} props
 */
export default function HybridBenchmarkSummaryCards({ results }) {
  if (!results.length) return null;

  const pipelineIds = [...new Set(results.map((row) => row.pipelineId))];
  const pipelineLabel =
    pipelineIds.length === 1 ? vaultPipelineShortLabel(pipelineIds[0]) : 'Mixed pipelines';
  const peakThroughput = results.reduce((best, row) =>
    row.throughputMbps > best.throughputMbps ? row : best,
  );
  const slowest = results.reduce((max, row) => (row.totalSec > max.totalSec ? row : max));
  const meanRSize = results.reduce((sum, row) => sum + row.rSize, 0) / results.length;

  const items = [
    {
      label: 'Pipeline',
      value: pipelineLabel,
      detail: `${results.length} size${results.length === 1 ? '' : 's'} measured`,
    },
    {
      label: 'Peak throughput',
      value: `${peakThroughput.throughputMbps.toFixed(2)} MB/s`,
      detail: `At ${peakThroughput.label}`,
    },
    {
      label: 'Longest round-trip',
      value: formatLabDuration(slowest.totalSec),
      detail: `At ${slowest.label}`,
    },
    {
      label: 'Mean R size',
      value: `${meanRSize.toFixed(3)}×`,
      detail: 'Stored JSON / plaintext',
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-lg border border-border bg-surface px-4 py-3"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
            {item.label}
          </p>
          <p className="mt-1 font-mono text-lg text-foreground">{item.value}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
        </div>
      ))}
    </div>
  );
}