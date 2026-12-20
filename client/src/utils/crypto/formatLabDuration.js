/** Human-readable duration for crypto lab timings (seconds in, string out). */
export function formatLabDuration(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return 'N/A';
  if (seconds <= 0) return '<1 µs';
  if (seconds < 0.000001) return `${(seconds * 1e9).toFixed(1)} ns`;
  if (seconds < 0.001) return `${(seconds * 1_000_000).toFixed(2)} µs`;
  if (seconds < 1) return `${(seconds * 1000).toFixed(3)} ms`;
  return `${seconds.toFixed(3)} s`;
}

/** @param {number} seconds */
export function formatLabDurationMs(seconds) {
  return formatLabDuration(seconds);
}

export function batchRepeatsForPlaintextBytes(byteLength) {
  if (byteLength <= 256) return 400;
  if (byteLength <= 16 * 1024) return 100;
  if (byteLength <= 256 * 1024) return 10;
  return 1;
}