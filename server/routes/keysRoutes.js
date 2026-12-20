const express = require('express');
const keysController = require('../controllers/keysController');
const { verifyToken } = require('../middleware/auth');
const { requireEmailVerified } = require('../middleware/requireEmailVerified');

const router = express.Router();

const cryptoAuth = [verifyToken, requireEmailVerified];

router.post('/', cryptoAuth, keysController.registerKeys);
router.get('/me', cryptoAuth, keysController.getMyKeys);

module.exports = router;