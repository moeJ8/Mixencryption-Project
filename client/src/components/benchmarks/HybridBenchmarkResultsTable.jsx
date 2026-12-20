import {
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../common/Table';
import { formatLabDuration } from '../../utils/crypto/formatLabDuration';
import { vaultPipelineShortLabel } from '../../utils/crypto/pipelines';
import { formatVaultByteSize } from '../../utils/vaultFile';

/**
 * @param {{ results: import('../../utils/crypto/hybridBenchmarks').HybridBenchmarkSizeResult[] }} props
 */
export default function HybridBenchmarkResultsTable({ results }) {
  if (!results.length) return null;

  const vaultSource = results[0]?.source === 'vault';

  return (
    <DataTable minWidth="48rem">
      <TableHeader>
        <TableRow>
          <TableHead rowSpan={2}>{vaultSource ? 'File' : 'Size'}</TableHead>
          <TableHead rowSpan={2}>Pipeline</TableHead>
          <TableHead rowSpan={2}>T total</TableHead>
          <TableHead rowSpan={2}>Throughput</TableHead>
          <TableHead rowSpan={2}>R size</TableHead>
          <TableHead colSpan={2} align="center" className="border-l border-border" caps={false}>
            Encrypt
          </TableHead>
          <TableHead colSpan={2} align="center" className="border-l border-border" caps={false}>
            Decrypt
          </TableHead>
          <TableHead rowSpan={2}>Rounds</TableHead>
        </TableRow>
        <TableRow>
          <TableHead className="border-l border-border text-xs">Bulk</TableHead>
          <TableHead className="text-xs">RSA wrap</TableHead>
          <TableHead className="border-l border-border text-xs">RSA unwrap</TableHead>
          <TableHead className="text-xs">Bulk</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map((row) => (
          <TableRow key={row.payloadId ?? row.label}>
            <TableCell className="max-w-40">
              <span className="block truncate font-mono text-xs" title={row.label}>
                {row.label}
              </span>
              {row.source === 'vault' ? (
                <span className="text-xs text-subtle-foreground">{formatVaultByteSize(row.sizeBytes)}</span>
              ) : null}
            </TableCell>
            <TableCell className="text-xs">{vaultPipelineShortLabel(row.pipelineId)}</TableCell>
            <TableCell className="font-mono text-xs">{formatLabDuration(row.totalSec)}</TableCell>
            <TableCell className="font-mono text-xs">{row.throughputMbps.toFixed(2)} MB/s</TableCell>
            <TableCell className="font-mono text-xs">{row.rSize.toFixed(3)}×</TableCell>
            <TableCell className="border-l border-border font-mono text-xs text-muted-foreground">
              {formatLabDuration(row.encrypt.bulk)}
            </TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {formatLabDuration(row.encrypt.wrap)}
            </TableCell>
            <TableCell className="border-l border-border font-mono text-xs text-muted-foreground">
              {formatLabDuration(row.decrypt.unwrap)}
            </TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {formatLabDuration(row.decrypt.bulk)}
            </TableCell>
            <TableCell className="font-mono text-xs text-subtle-foreground">{row.benchRounds}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}