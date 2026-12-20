import { bytesToHex, utf8ToBytes } from './encoding';
import { batchRepeatsForPlaintextBytes } from './formatLabDuration';
import { getLiveAlgorithmById } from './labLiveAlgorithms';
import { REFERENCE_MEDIANS_SEC } from './labPrimitives';

const WARMUP_ROUNDS = 2;
const MESSAGE_ROUNDS = 20;

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

async function timeRoundTrip(fn, data, repeats) {
  const start = performance.now();
  for (let i = 0; i < repeats; i += 1) {
    await fn(data);
  }
  const elapsedSec = (performance.now() - start) / 1000;
  return elapsedSec / repeats;
}

/**
 * @typedef {object} LabMessageRun
 * @property {string} id
 * @property {string} createdAt
 * @property {string} algorithmId
 * @property {string} algorithmName
 * @property {boolean} live
 * @property {string} source
 * @property {string} messagePreview
 * @property {string} messageText
 * @property {number} plaintextBytes
 * @property {number} medianRoundTripSec
 * @property {string | null} ivHex
 * @property {number | null} ciphertextBytes
 * @property {string | null} ciphertextPreviewHex
 * @property {boolean | null} aead
 * @property {number} timingBatchRepeats
 */

export const LAB_MESSAGE_MAX_CHARS = 32_768;

function previewMessage(text) {
  const trimmed = text.trim();
  if (trimmed.length <= 48) return trimmed;
  return `${trimmed.slice(0, 48)}…`;
}

function createRunId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * @param {string} algorithmId
 * @param {string} message
 * @param {string} algorithmName
 */
export async function runLiveMessageLab(algorithmId, message, algorithmName) {
  const config = await getLiveAlgorithmById(algorithmId);
  if (!config || !config.webCryptoAvailable) {
    throw new Error('This algorithm cannot run on a message in the browser.');
  }

  const plaintext = utf8ToBytes(message);
  if (plaintext.length === 0) {
    throw new Error('Enter a message before running.');
  }
  const timingBatchRepeats =
    config.messageTimingRepeats ?? batchRepeatsForPlaintextBytes(plaintext.length);
  const sampleRounds = config.messageSampleRounds ?? MESSAGE_ROUNDS;

  for (let i = 0; i < WARMUP_ROUNDS; i += 1) {
    await config.bench(plaintext);
  }

  const samples = [];
  for (let i = 0; i < sampleRounds; i += 1) {
    samples.push(await timeRoundTrip(config.bench, plaintext, timingBatchRepeats));
  }

  const detail = await config.detail(plaintext);

  /** @type {LabMessageRun} */
  return {
    id: createRunId(),
    createdAt: new Date().toISOString(),
    algorithmId,
    algorithmName,
    live: true,
    source: config.source,
    messagePreview: previewMessage(message),
    messageText: message,
    plaintextBytes: plaintext.length,
    medianRoundTripSec: median(samples),
    ivHex: detail.iv ? bytesToHex(detail.iv) : null,
    ciphertextBytes: detail.ciphertext?.length ?? null,
    ciphertextPreviewHex: detail.ciphertext ? bytesToHex(detail.ciphertext, 16) : null,
    aead: detail.aead,
    timingBatchRepeats,
  };
}

/**
 * @param {string} algorithmId
 * @param {string} algorithmName
 * @param {string} message
 */
export function createReferenceMessageRun(algorithmId, algorithmName, message) {
  const plaintext = utf8ToBytes(message);
  if (plaintext.length === 0) {
    throw new Error('Enter a message before adding a reference row.');
  }
  const seconds = REFERENCE_MEDIANS_SEC[algorithmId];
  if (seconds == null) {
    throw new Error('Unknown reference algorithm.');
  }

  return {
    id: createRunId(),
    createdAt: new Date().toISOString(),
    algorithmId,
    algorithmName,
    live: false,
    source: 'Reference (documented)',
    messagePreview: previewMessage(message),
    messageText: message,
    plaintextBytes: plaintext.length,
    medianRoundTripSec: seconds,
    ivHex: null,
    ciphertextBytes: null,
    ciphertextPreviewHex: null,
    aead: null,
    timingBatchRepeats: 1,
  };
}

export function messagesMatchForCompare(runA, runB) {
  return runA.messageText === runB.messageText;
}

/** Max saved runs in one compare view (charts and table). */
export const LAB_COMPARE_MAX_RUNS = 8;

/**
 * @param {string} messageText
 */
export function labMessageInputKey(messageText) {
  let hash = 0;
  for (let i = 0; i < messageText.length; i += 1) {
    hash = (Math.imul(31, hash) + messageText.charCodeAt(i)) | 0;
  }
  return `inp-${(hash >>> 0).toString(16)}-${messageText.length}`;
}

/**
 * @typedef {object} SavedLabInput
 * @property {string} key
 * @property {string} messageText
 * @property {string} messagePreview
 * @property {number} plaintextBytes
 * @property {number} runCount
 * @property {string} latestAt ISO timestamp of newest run for this plaintext.
 */

/**
 * @param {LabMessageRun[]} runs
 * @returns {SavedLabInput[]}
 */
export function listSavedLabInputs(runs) {
  /** @type {Map<string, SavedLabInput>} */
  const byKey = new Map();
  for (const run of runs) {
    const key = labMessageInputKey(run.messageText);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        key,
        messageText: run.messageText,
        messagePreview: run.messagePreview,
        plaintextBytes: run.plaintextBytes,
        runCount: 1,
        latestAt: run.createdAt,
      });
      continue;
    }
    existing.runCount += 1;
    if (run.createdAt > existing.latestAt) {
      existing.latestAt = run.createdAt;
      existing.messagePreview = run.messagePreview;
      existing.plaintextBytes = run.plaintextBytes;
    }
  }
  return [...byKey.values()].sort((a, b) => b.latestAt.localeCompare(a.latestAt));
}

/**
 * @param {LabMessageRun[]} runs
 * @param {string} inputKey
 */
export function filterRunsForLabInput(runs, inputKey) {
  if (!inputKey) return [];
  return runs.filter((run) => labMessageInputKey(run.messageText) === inputKey);
}

/**
 * @param {LabMessageRun[]} selected
 */
export function runsShareSameMessage(selected) {
  if (selected.length < 2) return true;
  const baseline = selected[0].messageText;
  return selected.every((run) => run.messageText === baseline);
}