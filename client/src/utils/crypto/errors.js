export const GENERIC_DECRYPT_MESSAGE = 'Decryption failed.';

export class CryptoUserError extends Error {
  constructor(message = GENERIC_DECRYPT_MESSAGE) {
    super(message);
    this.name = 'CryptoUserError';
  }
}

export function toCryptoUserError() {
  return new CryptoUserError();
}