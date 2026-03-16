// ============================================================
// ByLian AI – Rate Limiting Middleware (Redis-backed)
// Sliding window rate limiting per user dan per IP
// Menggunakan Redis untuk persistence cross-process
// ============================================================

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis').default;
const { redis } = require('../config/redis');
const { sendError } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Buat rate limiter dengan Redis store.
 * @param {Object} options
 * @param {number} options.windowMs - Window waktu dalam ms
 * @param {number} options.max - Max request per window
 * @param {string} options.keyPrefix - Prefix key Redis
 * @param {string} options.message - Pesan error dalam Bahasa Indonesia
 */
function createRateLimiter({ windowMs, max, keyPrefix, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,  // Return rate limit info di header
    legacyHeaders: false,
    // Redis store untuk persistence
    store: new RedisStore({
      client: redis,
      prefix: `bylianai:ratelimit:${keyPrefix}:`,
      sendCommand: (...args) => redis.call(...args),
    }),
    // Key generator: per user jika login, per IP jika tidak
    keyGenerator: (req) => {
      if (req.user?._id) return `user:${req.user._id}`;
      return `ip:${req.ip}`;
    },
    // Custom response handler
    handler: (req, res) => {
      logger.warn('🚦 Rate limit exceeded', {
        key: req.user?._id || req.ip,
        url: req.originalUrl,
      });

      return sendError(res, {
        message: message || 'Terlalu banyak permintaan. Silakan tunggu sebentar sebelum mencoba lagi.',
        statusCode: 429,
        code: 'RATE_LIMIT_EXCEEDED',
      });
    },
    // Skip untuk admin
    skip: (req) => req.user?.role === 'admin',
  });
}

// ── Preset Rate Limiters ───────────────────────────────────

// Rate limit global untuk semua endpoint: 60 req/menit
const globalRateLimit = createRateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 60,
  keyPrefix: 'global',
  message: 'Terlalu banyak permintaan. Batas 60 permintaan per menit.',
});

// Rate limit khusus AUTH endpoint (lebih ketat): 10 req/15 menit
const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: 'auth',
  message: 'Terlalu banyak percobaan login. Silakan tunggu 15 menit sebelum mencoba lagi.',
});

// Rate limit untuk AI endpoint: 30 req/menit (lebih hemat)
const aiRateLimit = createRateLimiter({
  windowMs: 60000,
  max: 30,
  keyPrefix: 'ai',
  message: 'Terlalu banyak request AI. Batas 30 permintaan per menit. Upgrade ke Pro untuk limit lebih tinggi.',
});

// Rate limit untuk upload file: 10 req/jam
const uploadRateLimit = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyPrefix: 'upload',
  message: 'Terlalu banyak upload file. Batas 10 file per jam.',
});

module.exports = { globalRateLimit, authRateLimit, aiRateLimit, uploadRateLimit, createRateLimiter };
