const User = require('../models/User');
const { writeAuditLog } = require('../services/auditLogService');
const getClientIp = require('../utils/getClientIp');
const { registerKeysSchema } = require('../validators/keysSchemas');

const KEY_FIELDS =
  'publicKeyPem wrappedPrivateKey wrapIv kdfSalt kdfIterations authProvider +passwordHash';

async function registerKeys(req, res, next) {
  try {
    const body = registerKeysSchema.parse(req.body);
    const user = await User.findById(req.user.id).select(KEY_FIELDS);
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!user.passwordHash) {
      return res.status(403).json({
        message: 'Set an account password before registering cryptographic keys.',
        code: 'ACCOUNT_PASSWORD_REQUIRED',
      });
    }

    const hadKeys = Boolean(user.publicKeyPem);

    user.publicKeyPem = body.publicKeyPem;
    user.wrappedPrivateKey = body.wrappedPrivateKey;
    user.wrapIv = body.wrapIv;
    user.kdfSalt = body.kdfSalt;
    user.kdfIterations = body.kdfIterations;
    await user.save();

    await writeAuditLog({
      userId: user._id,
      action: hadKeys ? 'KEY_ROTATE' : 'KEY_REGISTER',
      ipAddress: getClientIp(req),
      status: 'SUCCESS',
      details: hadKeys ? 'key_material_updated' : 'initial_key_register',
    });

    return res.status(hadKeys ? 200 : 201).json({
      message: hadKeys ? 'Keys updated.' : 'Keys registered.',
      hasCryptoKeys: true,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyKeys(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select(KEY_FIELDS);
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!user.passwordHash) {
      return res.status(403).json({
        message: 'Set an account password before using cryptographic keys.',
        code: 'ACCOUNT_PASSWORD_REQUIRED',
      });
    }

    if (!user.publicKeyPem) {
      return res.status(404).json({ message: 'No keys registered for this account.' });
    }

    return res.json({
      publicKeyPem: user.publicKeyPem,
      wrappedPrivateKey: user.wrappedPrivateKey,
      wrapIv: user.wrapIv,
      kdfSalt: user.kdfSalt,
      kdfIterations: user.kdfIterations,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { registerKeys, getMyKeys };