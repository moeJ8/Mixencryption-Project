/** @typedef {'hybrid-aes-gcm-rsa' | 'hybrid-chacha-rsa'} VaultPipelineId */

export const DEFAULT_VAULT_PIPELINE_ID = /** @type {VaultPipelineId} */ ('hybrid-aes-gcm-rsa');

export const VAULT_PIPELINES = [
  {
    id: /** @type {VaultPipelineId} */ ('hybrid-aes-gcm-rsa'),
    name: 'Hybrid: AES-256-GCM + RSA-OAEP',
    bulkLabel: 'AES-256-GCM with ephemeral session key',
    description: 'Default Vault pipeline. AES-NI friendly on many desktops.',
  },
  {
    id: /** @type {VaultPipelineId} */ ('hybrid-chacha-rsa'),
    name: 'Hybrid: ChaCha20-Poly1305 + RSA-OAEP',
    bulkLabel: 'ChaCha20-Poly1305 with ephemeral session key',
    description: 'Same hybrid shape, ChaCha AEAD for bulk encryption (when Web Crypto supports it).',
  },
];

/** @param {string | undefined | null} id */
export function normalizeVaultPipelineId(id) {
  const found = VAULT_PIPELINES.find((item) => item.id === id);
  return found?.id ?? DEFAULT_VAULT_PIPELINE_ID;
}

/** @param {string | undefined | null} id */
export function vaultPipelineLabel(id) {
  return VAULT_PIPELINES.find((item) => item.id === normalizeVaultPipelineId(id))?.name ?? 'Hybrid';
}

/** @param {string | undefined | null} id */
export function vaultPipelineShortLabel(id) {
  const normalized = normalizeVaultPipelineId(id);
  if (normalized === 'hybrid-chacha-rsa') return 'ChaCha20 + RSA';
  return 'AES-GCM + RSA';
}