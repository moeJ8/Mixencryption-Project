/** Control chars and common bidi overrides (metadata / display safety). */
const UNSAFE_TEXT_CHARS = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/;

const PATH_SEP_IN_NAME = /[/\\]/;

function hasUnsafeTextChars(value) {
  return UNSAFE_TEXT_CHARS.test(String(value));
}

function isSafeVaultFileName(name) {
  const s = String(name).trim();
  if (!s || PATH_SEP_IN_NAME.test(s)) return false;
  if (hasUnsafeTextChars(s)) return false;
  return true;
}

/** MIME type token: type/subtype with optional parameters stripped for check */
function isSafeMimeType(value) {
  const s = String(value).trim();
  if (!s || hasUnsafeTextChars(s)) return false;
  if (s.includes('<') || s.includes('>')) return false;
  return /^[a-z0-9.+*-]+\/[a-z0-9.+*-]+/i.test(s);
}

module.exports = {
  hasUnsafeTextChars,
  isSafeVaultFileName,
  isSafeMimeType,
};