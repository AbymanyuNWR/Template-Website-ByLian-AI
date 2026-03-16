// ============================================================
// ByLian AI – Auth Routes
// ============================================================

const express = require('express');
const router = express.Router();
const { register, login, logout, forgotPassword, resetPassword, getMe } = require('../../controllers/authController');
const { authenticate } = require('../../middleware/auth');
const { validate, schemas } = require('../../middleware/validate');
const { authRateLimit } = require('../../middleware/rateLimitRedis');

// Public routes (dengan rate limit ketat)
router.post('/register', authRateLimit, validate(schemas.register), register);
router.post('/login', authRateLimit, validate(schemas.login), login);
router.post('/forgot-password', authRateLimit, validate(schemas.forgotPassword), forgotPassword);
router.post('/reset-password', authRateLimit, validate(schemas.resetPassword), resetPassword);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);

module.exports = router;
