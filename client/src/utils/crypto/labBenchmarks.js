import { fillRandomBytes } from './encoding';
import { getLiveAlgorithmDefinitions } from './labLiveAlgorithms';
import { REFERENCE_ALGORITHMS, REFERENCE_MEDIANS_SEC } from './labPrimitives';
import { WARMUP_ROUNDS, throughputMbPerSec, timeMedianSeconds } from './timingStats';

const BENCH_ROUNDS = 8;

async function timeRounds(fn, data, rounds) {
  return timeMedianSeconds(() => fn(data), rounds);
}

/**
 * @param {number} sizeBytes
 * @param {string[]} algorithmIds Selected catalog ids (see labCatalog.js).
 */
export async function runLabComparison(sizeBytes, algorithmIds) {
  const selected = new Set(algorithmIds);
  if (selected.size === 0) {
    throw new Error('Select at least one algorithm to compare.');
  }

  const data = fillRandomBytes(sizeBytes);
  const liveDefs = await getLiveAlgorithmDefinitions();
  const results = [];

  for (const def of liveDefs) {
    if (!selected.has(def.id) || !def.webCryptoAvailable) continue;
    await timeRounds(def.bench, data, WARMUP_ROUNDS);
    const seconds = await timeRounds(def.bench, data, BENCH_ROUNDS);
    results.push({
      id: def.id,
      name: def.name,
      source: def.source,
      executionTimeSec: seconds,
      throughputMbps: throughputMbPerSec(sizeBytes, seconds),
      live: true,
    });
  }

  for (const ref of REFERENCE_ALGORITHMS) {
    if (!selected.has(ref.id)) continue;
    const seconds = REFERENCE_MEDIANS_SEC[ref.id] ?? null;
    results.push({
      id: ref.id,
      name: ref.name,
      source: ref.source,
      executionTimeSec: seconds,
      throughputMbps: seconds ? throughputMbPerSec(sizeBytes, seconds) : null,
      live: false,
    });
  }

  return results;
}