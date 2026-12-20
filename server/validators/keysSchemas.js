const { z } = require('zod');

const base64Field = z
  .string()
  .min(1)
  .max(2_000_000, 'Field is too large.')
  .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Invalid key encoding.');

const registerKeysSchema = z.object({
  publicKeyPem: z.string().min(1).max(8192),
  wrappedPrivateKey: base64Field,
  wrapIv: base64Field,
  kdfSalt: base64Field,
  kdfIterations: z.number().int().min(100_000).max(600_000),
});

module.exports = { registerKeysSchema };