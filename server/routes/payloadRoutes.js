const express = require('express');
const rateLimit = require('express-rate-limit');
const payloadController = require('../controllers/payloadController');
const cryptoEventController = require('../controllers/cryptoEventController');
const { verifyToken } = require('../middleware/auth');
const { requireEmailVerified } = require('../middleware/requireEmailVerified');
const validateObjectIdParam = require('../middleware/validateObjectIdParam');

const router = express.Router();

const cryptoAuth = [verifyToken, requireEmailVerified];

const cryptoEventLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many crypto event reports. Try again later.' },
});

router.post('/events', cryptoEventLimiter, cryptoAuth, cryptoEventController.recordCryptoEvent);
router.post('/', cryptoAuth, payloadController.createPayload);
router.get('/', cryptoAuth, payloadController.listPayloads);
router.get('/:id', validateObjectIdParam('id'), cryptoAuth, payloadController.getPayload);
router.delete('/:id', validateObjectIdParam('id'), cryptoAuth, payloadController.deletePayload);

module.exports = router;