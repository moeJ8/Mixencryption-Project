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
import { formatLabDuration } from '../../utils/crypto/formatLabDuration';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

/**
 * @param {object} props
 * @param {string[]} props.labels
 * @param {number[]} props.values
 * @param {string} props.datasetLabel
 * @param {string} props.yAxisTitle
 * @param {(value: number) => string} [props.formatValue]
 * @param {'x' | 'y'} [props.indexAxis]
 * @param {string} [props.className] Wrapper height class (default h-52).
 */
export default function LabBarChart({
  labels,
  values,
  datasetLabel,
  yAxisTitle,
  formatValue,
  indexAxis = 'x',
  className = 'h-52',
}) {
  const colors = useChartThemeColors();

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: datasetLabel,
          data: values,
          backgroundColor: colors.primary,
          hoverBackgroundColor: colors.accent,
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    }),
    [labels, values, colors.primary, colors.accent, datasetLabel],
  );

  const horizontal = indexAxis === 'y';

  const options = useMemo(
    () => ({
      indexAxis,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label(context) {
              const raw = horizontal ? context.parsed.x : context.parsed.y;
              if (formatValue) return `${datasetLabel}: ${formatValue(raw)}`;
              return `${datasetLabel}: ${raw}`;
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: horizontal && Boolean(yAxisTitle),
            text: yAxisTitle,
            color: colors.muted,
            font: { size: 11 },
          },
          ticks: { color: colors.muted, font: { size: 11 }, maxRotation: horizontal ? 0 : 45, minRotation: 0 },
          grid: { color: horizontal ? `${colors.border}88` : 'transparent', display: horizontal },
          beginAtZero: horizontal,
        },
        y: {
          title: {
            display: !horizontal && Boolean(yAxisTitle),
            text: yAxisTitle,
            color: colors.muted,
            font: { size: 11 },
          },
          ticks: { color: colors.muted, font: { size: 11 }, autoSkip: false },
          grid: { color: horizontal ? 'transparent' : `${colors.border}88` },
          beginAtZero: !horizontal,
        },
      },
    }),
    [colors, datasetLabel, formatValue, horizontal, indexAxis, yAxisTitle],
  );

  return (
    <div className={`w-full ${className}`}>
      <Bar data={data} options={options} />
    </div>
  );
}

/**
 * @param {{ algorithmName: string, medianRoundTripSec: number, ciphertextBytes: number | null }[]} runs
 */
function shortAlgorithmLabel(name) {
  return name.replace(' (256-bit)', '').replace('ChaCha20-Poly1305', 'ChaCha20');
}

export function LabRunComparisonCharts({ runs }) {
  const labels = runs.map((run) => shortAlgorithmLabel(run.algorithmName));
  const timesMicros = runs.map((run) => run.medianRoundTripSec * 1_000_000);
  const sizes = runs.map((run) => run.ciphertextBytes ?? 0);
  const hasSizes = runs.some((run) => run.ciphertextBytes != null);
  const horizontal = runs.length > 3;
  const chartStyle = horizontal
    ? { height: `${Math.max(160, runs.length * 40 + 48)}px` }
    : undefined;

  return (
    <div className={`mt-4 grid gap-4 ${hasSizes ? 'lg:grid-cols-2' : ''}`}>
      <ChartPanel title="Round-trip time">
        <div style={chartStyle} className={horizontal ? 'w-full' : undefined}>
          <LabBarChart
            labels={labels}
            values={timesMicros}
            datasetLabel="Median round-trip"
            yAxisTitle="Microseconds"
            formatValue={(micros) => formatLabDuration(micros / 1_000_000)}
            indexAxis={horizontal ? 'y' : 'x'}
            className={horizontal ? 'h-full min-h-40' : 'h-52'}
          />
        </div>
      </ChartPanel>
      {hasSizes ? (
        <ChartPanel title="Ciphertext size">
          <div style={chartStyle} className={horizontal ? 'w-full' : undefined}>
            <LabBarChart
              labels={labels}
              values={sizes}
              datasetLabel="Ciphertext"
              yAxisTitle="Bytes"
              formatValue={(bytes) => `${bytes} B`}
              indexAxis={horizontal ? 'y' : 'x'}
              className={horizontal ? 'h-full min-h-40' : 'h-52'}
            />
          </div>
        </ChartPanel>
      ) : null}
    </div>
  );
}

function ChartPanel({ title, children }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-subtle-foreground">{title}</p>
      {children}
    </div>
  );
}