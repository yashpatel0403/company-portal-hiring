const express = require('express');
const { login, verifyLoginOtp, getMe } = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', login);
router.post('/verify-otp', verifyLoginOtp);
router.get('/me', protect, adminOnly, getMe);

module.exports = router;