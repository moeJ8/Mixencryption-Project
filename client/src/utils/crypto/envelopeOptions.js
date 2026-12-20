/**
 * @typedef {{ compressBeforeEncrypt?: boolean }} EnvelopeBuildOptions
 */

/** @param {EnvelopeBuildOptions | undefined} options */
export function normalizeEnvelopeBuildOptions(options) {
  return {
    compressBeforeEncrypt: options?.compressBeforeEncrypt === true,
  };
}