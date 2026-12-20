const API_CLIENT_HEADER = 'x-mixencryption-client';
const API_CLIENT_VALUE = '1';

/**
 * Blocks classic cross-site form posts: browsers cannot set this header on simple requests
 * and foreign origins fail CORS preflight unless allowlisted.
 */
function requireApiClientHeader(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  if (req.get(API_CLIENT_HEADER) !== API_CLIENT_VALUE) {
    return res.status(403).json({ message: 'Invalid request.' });
  }

  return next();
}

module.exports = { requireApiClientHeader, API_CLIENT_HEADER, API_CLIENT_VALUE };