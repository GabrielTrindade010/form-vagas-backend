const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const adminAuthController = require('../controllers/AdminAuthController');
const { authMiddleware } = require('../../infrastructure/security/authMiddleware');

// Rate limit mais restrito para login: máximo 5 tentativas por IP a cada 15 min
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    error: 'TooManyRequests',
    message: 'Muitas tentativas de login a partir deste IP. Bloqueado por 15 minutos.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/login', loginLimiter, (req, res) => adminAuthController.login(req, res));
router.post('/refresh', (req, res) => adminAuthController.refresh(req, res));
router.post('/logout', authMiddleware, (req, res) => adminAuthController.logout(req, res));
router.get('/me', authMiddleware, (req, res) => adminAuthController.me(req, res));

module.exports = router;
