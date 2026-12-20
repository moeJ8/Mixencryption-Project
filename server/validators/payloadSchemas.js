const { z } = require('zod');
const { hasUnsafeTextChars, isSafeMimeType, isSafeVaultFileName } = require('../utils/safeText');

/** MongoDB 16 MiB BSON doc; ciphertext base64 ~4/3× plaintext (matches client MAX_VAULT_PLAINTEXT_BYTES). */
const MAX_PLAINTEXT_BYTES = 12 * 1024 * 1024;
const MAX_ENVELOPE_BASE64_CHARS = 17_000_000;

const base64Field = z
  .string()
  .min(1)
  .max(MAX_ENVELOPE_BASE64_CHARS, 'Envelope field is too large.')
  .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Invalid envelope encoding.');

const metadataSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .refine(isSafeVaultFileName, 'File name contains invalid characters.'),
  mimeType: z
    .string()
    .trim()
    .min(1)
    .max(127)
    .refine(isSafeMimeType, 'Mime type is invalid.'),
  originalSize: z.number().int().min(0).max(MAX_PLAINTEXT_BYTES),
  compressedSize: z.number().int().min(0).nullable().optional(),
});

const createPayloadSchema = z.object({
  pipeline: z.enum(['hybrid-aes-gcm-rsa', 'hybrid-chacha-rsa']).default('hybrid-aes-gcm-rsa'),
  ciphertext: base64Field,
  iv: base64Field,
  authTag: base64Field,
  wrappedKey: base64Field,
  metadata: metadataSchema,
});

const cryptoEventSchema = z.object({
  action: z.enum(['DECRYPT_PAYLOAD', 'TAMPER_DETECTED']),
  status: z.enum(['SUCCESS', 'FAILURE']),
  details: z
    .string()
    .max(500)
    .optional()
    .default('')
    .refine((value) => !hasUnsafeTextChars(value), 'Details contain invalid characters.'),
});

module.exports = { createPayloadSchema, cryptoEventSchema };