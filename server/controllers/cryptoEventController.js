const { writeAuditLog } = require('../services/auditLogService');
const getClientIp = require('../utils/getClientIp');
const { cryptoEventSchema } = require('../validators/payloadSchemas');

async function recordCryptoEvent(req, res, next) {
  try {
    const body = cryptoEventSchema.parse(req.body);
    await writeAuditLog({
      userId: req.user.id,
      action: body.action,
      ipAddress: getClientIp(req),
      status: body.status,
      details: body.details || '',
    });
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = { recordCryptoEvent };