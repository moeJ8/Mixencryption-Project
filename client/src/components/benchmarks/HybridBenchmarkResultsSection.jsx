import Button from '../common/Button';
import Card from '../common/Card';
import HybridBenchmarkCharts from './HybridBenchmarkCharts';
import HybridBenchmarkResultsTable from './HybridBenchmarkResultsTable';
import HybridBenchmarkSummaryCards from './HybridBenchmarkSummaryCards';

/**
 * @param {object} props
 * @param {import('../../utils/crypto/hybridBenchmarks').HybridBenchmarkSizeResult[]} props.results
 * @param {() => void} props.onClear
 * @param {boolean} props.running
 * @param {'ladder' | 'vault' | undefined} [props.resultsMode]
 */
export default function HybridBenchmarkResultsSection({ results, onClear, running, resultsMode }) {
  if (!results.length) {
    return (
      <Card title="Results">
        <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">No results yet</p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Use payload ladder or Vault envelopes in Run setup, then run the benchmark. Charts and the
            detailed table appear here.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card title="Results">
        <div className="-mt-2 mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <p className="text-sm text-muted-foreground">
            Median timings from local hybrid round-trips
            {resultsMode === 'vault' ? ' on your Vault files' : ''}.
          </p>
          <Button type="button" variant="secondary" size="sm" disabled={running} onClick={onClear}>
            Clear results
          </Button>
        </div>
        <HybridBenchmarkSummaryCards results={results} />
      </Card>

      <Card title="Charts">
        <HybridBenchmarkCharts results={results} />
      </Card>

      <Card title="Detailed timings">
        <p className="mb-4 text-sm text-muted-foreground">
          Per-size encrypt and decrypt segments. Values are medians over multiple samples (fewer at 5
          MB).
        </p>
        <HybridBenchmarkResultsTable results={results} />
      </Card>
    </div>
  );
}