const STORAGE_KEY = 'mixencryption-lab-runs-v1';
const MAX_RUNS = 30;

/**
 * @typedef {import('./labMessageRuns').LabMessageRun} LabMessageRun
 */

/** @returns {LabMessageRun[]} */
export function loadLabRuns() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** @param {LabMessageRun[]} runs */
export function saveLabRuns(runs) {
  const trimmed = runs.slice(0, MAX_RUNS);
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  return trimmed;
}

/** @param {LabMessageRun} run */
export function appendLabRun(run) {
  const next = [run, ...loadLabRuns()].slice(0, MAX_RUNS);
  saveLabRuns(next);
  return next;
}

export function clearLabRuns() {
  sessionStorage.removeItem(STORAGE_KEY);
}