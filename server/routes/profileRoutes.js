const express = require('express');
const rateLimit = require('express-rate-limit');
const profileController = require('../controllers/profileController');
const { avatarUploadMiddleware } = require('../middleware/uploadAvatar');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

const avatarLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many upload attempts. Try again later.' },
});

const passwordSetupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again later.' },
});

const profileUpdateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many update attempts. Try again later.' },
});

router.use(verifyToken);

router.get('/vault-summary', profileController.getVaultSummary);
router.patch('/', profileUpdateLimiter, profileController.updateProfile);
router.post('/change-password', passwordSetupLimiter, profileController.changeAccountPassword);

router.post(
  '/avatar',
  avatarLimiter,
  avatarUploadMiddleware,
  profileController.uploadAvatar,
);
router.delete('/avatar', avatarLimiter, profileController.removeAvatar);
router.post('/account-password', passwordSetupLimiter, profileController.setAccountPassword);

module.exports = router;
