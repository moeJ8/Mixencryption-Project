import { getLiveAlgorithmDefinitions } from './labLiveAlgorithms';
import { REFERENCE_ALGORITHMS } from './labPrimitives';

/** @typedef {{ id: string, name: string, kind: 'live' | 'reference', hint?: string, webCryptoAvailable?: boolean, messageTimingRepeats?: number, messageSampleRounds?: number, throughputEligible?: boolean }} LabAlgorithmOption */

export async function getAvailableLabAlgorithms() {
  const liveDefs = await getLiveAlgorithmDefinitions();
  /** @type {LabAlgorithmOption[]} */
  const items = liveDefs.map((def) => ({
    id: def.id,
    name: def.name,
    kind: 'live',
    hint: def.hint,
    webCryptoAvailable: def.webCryptoAvailable,
    messageTimingRepeats: def.messageTimingRepeats,
    messageSampleRounds: def.messageSampleRounds,
    throughputEligible: def.throughputEligible !== false,
  }));

  for (const ref of REFERENCE_ALGORITHMS) {
    items.push({
      id: ref.id,
      name: ref.name,
      kind: 'reference',
      hint: 'Placeholder timing from project reference table (not executed here).',
    });
  }
  return items;
}