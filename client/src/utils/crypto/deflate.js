const DEFLATE_RAW = 'deflate-raw';

export function isDeflateSupported() {
  return (
    typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'
  );
}

/**
 * Raw DEFLATE (RFC 1951) in the browser. Plaintext never leaves the client.
 * @param {Uint8Array} bytes
 * @returns {Promise<Uint8Array>}
 */
export async function deflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream(DEFLATE_RAW));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * @param {Uint8Array} bytes
 * @returns {Promise<Uint8Array>}
 */
export async function inflateRaw(bytes) {
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream(DEFLATE_RAW));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}