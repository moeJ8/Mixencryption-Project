const bcrypt = require('bcryptjs');
const Payload = require('../models/Payload');
const User = require('../models/User');
const { isCloudinaryConfigured } = require('../config/cloudinary');
const { writeAuditLog } = require('../services/auditLogService');
const { deleteUserAvatar, uploadUserAvatar } = require('../services/cloudinaryAvatarService');
const getClientIp = require('../utils/getClientIp');
const { issueEmailVerification } = require('../services/verificationService');
const {
  changeAccountPasswordSchema,
  setAccountPasswordSchema,
} = require('../validators/authSchemas');
const { updateProfileSchema } = require('../validators/profileSchemas');

const BCRYPT_ROUNDS = 12;

async function uploadAvatar(req, res, next) {
  const ip = getClientIp(req);
  try {
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({ message: 'Profile photo upload is not configured.' });
    }

    const user = await User.findById(req.user.id).select('+profileImagePublicId');
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (user.profileImagePublicId) {
      await deleteUserAvatar(user.profileImagePublicId);
    }

    const result = await uploadUserAvatar(user._id.toString(), req.file.buffer);
    user.profileImageUrl = result.secure_url;
    user.profileImagePublicId = result.public_id;
    await user.save();

    await writeAuditLog({
      userId: user._id,
      action: 'PROFILE_AVATAR_UPDATED',
      ipAddress: ip,
      status: 'SUCCESS',
    });

    return res.json({
      message: 'Profile photo updated.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    console.error('Avatar upload failed:', err.message);
    return next(err);
  }
}

async function removeAvatar(req, res, next) {
  const ip = getClientIp(req);
  try {
    const user = await User.findById(req.user.id).select('+profileImagePublicId');
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (user.profileImagePublicId) {
      await deleteUserAvatar(user.profileImagePublicId);
    }

    user.profileImageUrl = null;
    user.profileImagePublicId = null;
    await user.save();

    await writeAuditLog({
      userId: user._id,
      action: 'PROFILE_AVATAR_REMOVED',
      ipAddress: ip,
      status: 'SUCCESS',
    });

    return res.json({
      message: 'Profile photo removed.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function setAccountPassword(req, res, next) {
  const ip = getClientIp(req);
  try {
    const body = setAccountPasswordSchema.parse(req.body);
    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (user.passwordHash) {
      return res.status(400).json({
        message: 'Account password is already set. Use forgot password to change it.',
      });
    }

    user.passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
    await user.save();

    await writeAuditLog({
      userId: user._id,
      action: 'ACCOUNT_PASSWORD_SET',
      ipAddress: ip,
      status: 'SUCCESS',
      details: user.authProvider,
    });

    return res.json({
      message: 'Account password saved.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function changeAccountPassword(req, res, next) {
  const ip = getClientIp(req);
  try {
    const body = changeAccountPasswordSchema.parse(req.body);
    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        message: 'No account password is set yet. Set one from Workspace or Profile first.',
      });
    }

    const currentOk = await bcrypt.compare(body.currentPassword, user.passwordHash);
    if (!currentOk) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(body.newPassword, BCRYPT_ROUNDS);
    await user.save();

    await writeAuditLog({
      userId: user._id,
      action: 'PASSWORD_CHANGED',
      ipAddress: ip,
      status: 'SUCCESS',
    });

    return res.json({
      message: 'Password updated.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

async function assertUniqueProfileFields(userId, { username, email }) {
  const [usernameTaken, emailTaken] = await Promise.all([
    User.exists({ username, _id: { $ne: userId } }),
    User.exists({ email, _id: { $ne: userId } }),
  ]);
  if (usernameTaken) {
    return 'That username is already taken.';
  }
  if (emailTaken) {
    return 'That email is already registered.';
  }
  return null;
}

async function updateProfile(req, res, next) {
  const ip = getClientIp(req);
  try {
    const body = updateProfileSchema.parse(req.body);
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const conflict = await assertUniqueProfileFields(user._id, body);
    if (conflict) {
      return res.status(409).json({ message: conflict });
    }

    const emailChanged = body.email !== user.email;
    user.name = body.name;
    user.username = body.username;
    user.email = body.email;

    if (emailChanged) {
      user.isEmailVerified = false;
    }

    await user.save();

    if (emailChanged) {
      try {
        await issueEmailVerification(user);
      } catch (emailErr) {
        console.error('Verification email after profile update failed:', emailErr);
        return res.status(503).json({
          message: 'Profile saved but we could not send verification email. Try resend from Profile.',
          user: user.toSafeJSON(),
        });
      }
    }

    await writeAuditLog({
      userId: user._id,
      action: 'USER_UPDATED',
      ipAddress: ip,
      status: 'SUCCESS',
      details: 'self',
    });

    const message = emailChanged
      ? 'Profile updated. Check your inbox to verify your new email address.'
      : 'Profile updated.';

    return res.json({ message, user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
}

async function getVaultSummary(req, res, next) {
  try {
    const vaultEnvelopeCount = await Payload.countDocuments({ ownerId: req.user.id });
    return res.json({ vaultEnvelopeCount });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  uploadAvatar,
  removeAvatar,
  setAccountPassword,
  changeAccountPassword,
  updateProfile,
  getVaultSummary,
};
