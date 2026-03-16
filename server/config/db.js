// ============================================================
// ByLian AI – MongoDB Connection Config
// Dengan retry exponential backoff dan event monitoring
// ============================================================

const mongoose = require('mongoose');
const logger = require('../utils/logger');

// State untuk tracking retry attempts
let retryCount = 0;
const MAX_RETRIES = 5;

/**
 * Koneksi ke MongoDB dengan retry strategy.
 * Retry max 5x dengan delay exponential: 1s, 2s, 4s, 8s, 16s
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  try {
    await mongoose.connect(mongoUri, {
      // Connection pool settings untuk production
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      // Heartbeat untuk deteksi koneksi mati
      heartbeatFrequencyMS: 30000,
    });

    retryCount = 0; // reset counter setelah berhasil connect
    logger.info('✅ MongoDB terhubung berhasil', {
      host: mongoose.connection.host,
      db: mongoose.connection.name,
    });
  } catch (error) {
    retryCount++;

    if (retryCount > MAX_RETRIES) {
      logger.error('💀 Gagal konek MongoDB setelah 5 percobaan. Server berhenti.', { error: error.message });
      process.exit(1);
    }

    // Exponential backoff: 2^retryCount * 1000ms
    const delay = Math.pow(2, retryCount) * 1000;
    logger.warn(`⚠️ MongoDB gagal konek, percobaan ${retryCount}/${MAX_RETRIES}. Retry dalam ${delay}ms...`, {
      error: error.message,
    });

    await new Promise((resolve) => setTimeout(resolve, delay));
    return connectDB(); // rekursif retry
  }
}

// ── Event listeners ────────────────────────────────────────

// Koneksi terputus (contoh: network error)
mongoose.connection.on('disconnected', () => {
  logger.warn('⚠️ MongoDB terputus. Mencoba reconnect...');
});

// Reconnect berhasil
mongoose.connection.on('reconnected', () => {
  logger.info('✅ MongoDB berhasil reconnect');
});

// Error setelah koneksi awal (contoh: network error tiba-tiba)
mongoose.connection.on('error', (error) => {
  logger.error('❌ MongoDB connection error', { error: error.message });
});

module.exports = { connectDB };
