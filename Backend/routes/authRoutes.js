const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { getMe, login, logout, refresh, register } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const requireTrustedOrigin = require('../middleware/trustedOrigin');
const validate = require('../middleware/validate');
const { loginSchema, registerSchema } = require('../utils/authValidation');

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/register', requireTrustedOrigin, authLimiter, validate(registerSchema), register);
router.post('/login', requireTrustedOrigin, authLimiter, validate(loginSchema), login);
router.post('/refresh', requireTrustedOrigin, refresh);
router.post('/logout', requireTrustedOrigin, logout);
router.get('/me', protect, getMe);

module.exports = router;