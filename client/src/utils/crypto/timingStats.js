export const WARMUP_ROUNDS = 2;

export function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/**
 * @param {() => Promise<void>} fn
 * @param {number} rounds
 */
export async function timeMedianSeconds(fn, rounds) {
  const samples = [];
  for (let i = 0; i < rounds; i += 1) {
    const start = performance.now();
    await fn();
    samples.push((performance.now() - start) / 1000);
  }
  return median(samples);
}

/** @param {number} sizeBytes */
export function benchRoundsForPayloadSize(sizeBytes) {
  return sizeBytes > 1024 * 1024 ? 3 : 8;
}

export function throughputMbPerSec(bytes, seconds) {
  if (seconds <= 0) return 0;
  return bytes / seconds / (1024 * 1024);
}