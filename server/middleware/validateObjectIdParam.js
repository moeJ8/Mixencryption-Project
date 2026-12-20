const mongoose = require('mongoose');

/**
 * @param {string} [paramName]
 */
function validateObjectIdParam(paramName = 'id') {
  return (req, res, next) => {
    const raw = req.params[paramName];
    if (typeof raw !== 'string' || !mongoose.Types.ObjectId.isValid(raw)) {
      return res.status(400).json({ message: 'Invalid id.' });
    }
    const canonical = new mongoose.Types.ObjectId(raw).toString();
    if (canonical !== raw) {
      return res.status(400).json({ message: 'Invalid id.' });
    }
    return next();
  };
}

module.exports = validateObjectIdParam;