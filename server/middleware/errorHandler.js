function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      message: 'Envelope JSON is too large for the server. Try a smaller file.',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id.' });
  }

  if (err.name === 'ZodError') {
    const first = err.issues?.[0];
    const message = first?.message || 'Invalid request.';
    return res.status(400).json({ message });
  }

  const errMessage = String(err.message || '');
  if (
    errMessage.includes('16777216') ||
    /larger than( the)? maximum/i.test(errMessage) ||
    err.name === 'BSONError'
  ) {
    return res.status(413).json({
      message:
        'Envelope is too large to store. Use a smaller file (max 12 MiB plaintext on MongoDB Atlas).',
    });
  }

  if (err.code === 11000) {
    const keyPattern = err.keyPattern || {};
    if (Object.prototype.hasOwnProperty.call(keyPattern, 'metadata.fileName')) {
      return res.status(409).json({
        message: 'An envelope with that file name already exists in your Vault.',
      });
    }
    const field = Object.keys(keyPattern)[0] || 'field';
    return res.status(409).json({
      message: `An account with that ${field} already exists.`,
    });
  }

  console.error(err);
  return res.status(500).json({ message: 'Something went wrong.' });
}

module.exports = errorHandler;
