import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { useChartThemeColors } from '../../hooks/useChartThemeColors';
import LabBarChart from '../crypto/LabBarChart';
import { formatLabDuration } from '../../utils/crypto/formatLabDuration';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

function secondsToMs(sec) {
  return sec * 1000;
}

function ChartBlock({ title, hint, children }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </div>
  );
}

/**
 * @param {{ results: import('../../utils/crypto/hybridBenchmarks').HybridBenchmarkSizeResult[] }} props
 */
function HybridSegmentLatencyChart({ results }) {
  const colors = useChartThemeColors();
  const labels = results.map((row) => row.label);

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'DEFLATE',
          data: results.map((row) => secondsToMs(row.encrypt.compress)),
          backgroundColor: `${colors.muted}44`,
          stack: 'encrypt',
        },
        {
          label: 'Bulk encrypt',
          data: results.map((row) => secondsToMs(row.encrypt.bulk)),
          backgroundColor: colors.primary,
          stack: 'encrypt',
        },
        {
          label: 'RSA wrap',
          data: results.map((row) => secondsToMs(row.encrypt.wrap)),
          backgroundColor: colors.accent,
          stack: 'encrypt',
        },
        {
          label: 'RSA unwrap',
          data: results.map((row) => secondsToMs(row.decrypt.unwrap)),
          backgroundColor: `${colors.primary}99`,
          stack: 'decrypt',
        },
        {
          label: 'Bulk decrypt',
          data: results.map((row) => secondsToMs(row.decrypt.bulk)),
          backgroundColor: `${colors.accent}99`,
          stack: 'decrypt',
        },
      ],
    }),
    [labels, results, colors],
  );

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: colors.muted, font: { size: 11 }, boxWidth: 12, padding: 12 },
        },
        tooltip: {
          callbacks: {
            label(context) {
              const ms = context.parsed.y ?? 0;
              return `${context.dataset.label}: ${formatLabDuration(ms / 1000)}`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          ticks: { color: colors.muted, font: { size: 11 } },
          grid: { display: false },
        },
        y: {
          stacked: true,
          title: {
            display: true,
            text: 'Milliseconds (median)',
            color: colors.muted,
            font: { size: 11 },
          },
          ticks: { color: colors.muted, font: { size: 11 } },
          grid: { color: `${colors.border}88` },
          beginAtZero: true,
        },
      },
    }),
    [colors],
  );

  return (
    <ChartBlock
      title="Latency by segment"
      hint="Side-by-side stacks per size: encrypt (left bar group) and decrypt (right bar group)."
    >
      <div className="h-72 w-full">
        <Bar data={data} options={options} />
      </div>
    </ChartBlock>
  );
}

/**
 * @param {{ results: import('../../utils/crypto/hybridBenchmarks').HybridBenchmarkSizeResult[] }} props
 */
export default function HybridBenchmarkCharts({ results }) {
  if (!results.length) return null;

  const labels = results.map((row) => row.label);
  const totalMs = results.map((row) => secondsToMs(row.totalSec));
  const rSizeValues = results.map((row) => row.rSize);

  return (
    <div className="space-y-4">
      <HybridSegmentLatencyChart results={results} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartBlock title="Total round-trip (T total)" hint="Encrypt plus decrypt, median per size.">
          <LabBarChart
            labels={labels}
            values={totalMs}
            datasetLabel="Median round-trip"
            yAxisTitle="Milliseconds"
            formatValue={(ms) => formatLabDuration(ms / 1000)}
            className="h-52"
          />
        </ChartBlock>
        <ChartBlock title="Size overhead (R size)" hint="JSON envelope length divided by plaintext bytes.">
          <LabBarChart
            labels={labels}
            values={rSizeValues}
            datasetLabel="Stored / plaintext"
            yAxisTitle="Ratio (×)"
            formatValue={(ratio) => `${ratio.toFixed(3)}×`}
            className="h-52"
          />
        </ChartBlock>
      </div>
    </div>
  );
}