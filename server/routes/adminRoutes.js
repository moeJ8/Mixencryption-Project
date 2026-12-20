const express = require('express');
const rateLimit = require('express-rate-limit');
const adminController = require('../controllers/adminController');
const validateObjectIdParam = require('../middleware/validateObjectIdParam');
const { avatarUploadMiddleware } = require('../middleware/uploadAvatar');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

const avatarLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many upload attempts. Try again later.' },
});

router.use(verifyToken, requireRole('admin'));

const userIdParam = validateObjectIdParam('id');

router.get('/users', adminController.listUsers);
router.get('/users/:id/activity', userIdParam, adminController.listUserActivity);
router.post(
  '/users/:id/avatar',
  userIdParam,
  avatarLimiter,
  avatarUploadMiddleware,
  adminController.uploadUserAvatar,
);
router.delete('/users/:id/avatar', userIdParam, avatarLimiter, adminController.removeUserAvatar);
router.get('/users/:id', userIdParam, adminController.getUser);
router.patch('/users/:id', userIdParam, adminController.updateUser);
router.delete('/users/:id', userIdParam, adminController.deleteUser);
router.get('/audit', adminController.listAuditLogs);

module.exports = router;
