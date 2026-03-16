// ============================================================
// ByLian AI – Redis Client Configuration
// ioredis dengan retry strategy exponential backoff
// Key prefix 'bylianai:' untuk semua key agar tidak collision
// ============================================================

const Redis = require('ioredis');
const logger = require('../utils/logger');

// Konfigurasi retry strategy – hanya retry jika bukan error kredensial
const retryStrategy = (times) => {
  // Jika sudah mencoba lebih dari 10x, berhenti retry
  if (times > 10) {
    logger.error('💀 Redis: retry limit terlampaui, koneksi dibatalkan');
    return null; // null = stop retrying
  }
  // Exponential backoff: min 1s, max 30s
  const delay = Math.min(Math.pow(2, times) * 100, 30000);
  logger.warn(`⚠️ Redis reconnecting... percobaan ke-${times}, delay: ${delay}ms`);
  return delay;
};

// Buat client Redis utama
const redis = new Redis(process.env.REDIS_URL, {
  // Prefix semua key agar tidak collision dengan aplikasi lain di server yang sama
  keyPrefix: process.env.REDIS_KEY_PREFIX || 'bylianai:',

  // Password opsional
  password: process.env.REDIS_PASSWORD || undefined,

  // Retry strategy
  retryStrategy,

  // Reconnect saat connection error
  reconnectOnError: (err) => {
    const targetErrors = ['READONLY', 'ECONNRESET', 'ECONNREFUSED'];
    return targetErrors.some((errMsg) => err.message.includes(errMsg));
  },

  // Enable offline queue – request tersimpan saat Redis disconnect
  enableOfflineQueue: true,

  // Max waiting untuk offline queue
  maxRetriesPerRequest: null,

  // Lazy connect – koneksi dibuat saat pertama digunakan
  lazyConnect: false,

  // Command timeout
  commandTimeout: 5000,
});

// Buat client Redis terpisah untuk BullMQ
// BullMQ butuh client yang tidak pakai keyPrefix karena kelola key sendiri
const bullMQRedisClient = new Redis(process.env.REDIS_URL, {
  password: process.env.REDIS_PASSWORD || undefined,
  retryStrategy,
  reconnectOnError: (err) => {
    return err.message.includes('READONLY');
  },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

// ── Event listeners ────────────────────────────────────────

redis.on('connect', () => {
  logger.info('🔗 Redis: connecting...');
});

redis.on('ready', () => {
  logger.info('✅ Redis terhubung dan siap digunakan');
});

redis.on('error', (error) => {
  logger.error('❌ Redis error', { error: error.message });
});

redis.on('close', () => {
  logger.warn('⚠️ Redis koneksi ditutup');
});

redis.on('reconnecting', () => {
  logger.warn('🔄 Redis sedang reconnect...');
});

bullMQRedisClient.on('error', (error) => {
  logger.error('❌ BullMQ Redis error', { error: error.message });
});

/**
 * Get status Redis untuk healthcheck endpoint.
 * @returns {Promise<'connected'|'disconnected'>}
 */
async function getRedisStatus() {
  try {
    await redis.ping();
    return 'connected';
  } catch {
    return 'disconnected';
  }
}

module.exports = { redis, bullMQRedisClient, getRedisStatus };
