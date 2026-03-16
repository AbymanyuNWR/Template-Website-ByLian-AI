// ============================================================
// ByLian AI – BullMQ AI Queue Worker
// Worker untuk memproses AI background jobs
// Concurrency 5, priority-based, retry 3x exponential backoff
// Failed jobs: log + notify user via socket
// ============================================================

const { Worker } = require('bullmq');
const { bullMQRedisClient } = require('../config/redis');
const { processAIRequest } = require('../services/aiOrchestration');
const logger = require('../utils/logger');

// Worker instance – dibuat setelah io tersedia
let workerInstance = null;

/**
 * Buat dan start BullMQ worker.
 * Dipanggil dari server.js setelah socket.io ready.
 * @param {Object} io - Socket.io server instance
 * @returns {Worker} - Worker instance
 */
function createAIWorker(io) {
  if (workerInstance) {
    logger.warn('⚠️ AI Worker sudah berjalan, skip create baru');
    return workerInstance;
  }

  workerInstance = new Worker(
    'ai-tasks',
    async (job) => {
      const { userId, tool, params, socketId } = job.data;

      logger.info('🔄 AI Worker memproses job', {
        jobId: job.id,
        jobName: job.name,
        userId,
        tool,
        attempt: job.attemptsMade + 1,
      });

      // Emit status ke user bahwa job sedang diproses
      if (io && socketId) {
        io.of('/user').to(socketId).emit('ai:job:processing', {
          jobId: job.id,
          tool,
          message: 'Permintaan AI Anda sedang diproses...',
        });
      }

      // Proses AI request
      const result = await processAIRequest(
        { ...job.data, jobId: job.id },
        io
      );

      // Emit result ke user via socket
      if (io && socketId) {
        io.of('/user').to(socketId).emit('ai:job:completed', {
          jobId: job.id,
          tool,
          result,
          message: 'Permintaan AI berhasil diselesaikan',
        });
      }

      return result;
    },
    {
      connection: bullMQRedisClient,
      // Proses MAX 5 job secara bersamaan (sesuaikan dengan kapasitas server)
      concurrency: parseInt(process.env.QUEUE_CONCURRENCY) || 5,
      // Batasi rate processing agar tidak overload OpenAI
      limiter: {
        max: 20,
        duration: 1000, // 20 job per detik
      },
    }
  );

  // ── Event Listeners ─────────────────────────────────────

  workerInstance.on('completed', (job, result) => {
    logger.info('✅ AI Job selesai', {
      jobId: job.id,
      jobName: job.name,
      userId: job.data.userId,
      tokensUsed: result?.tokensUsed,
    });
  });

  workerInstance.on('failed', async (job, error) => {
    logger.error('❌ AI Job gagal', {
      jobId: job?.id,
      jobName: job?.name,
      userId: job?.data?.userId,
      attempt: job?.attemptsMade,
      maxAttempts: job?.opts?.attempts,
      error: error.message,
    });

    // Setelah semua retry habis, notify user
    if (job && job.attemptsMade >= (job.opts?.attempts || 3)) {
      const { userId, socketId, tool } = job.data;

      if (io && socketId) {
        io.of('/user').to(socketId).emit('ai:job:failed', {
          jobId: job.id,
          tool,
          message: 'Permintaan AI Anda gagal diproses setelah beberapa percobaan. Silakan coba lagi.',
          error: error.code === 'CREDIT_INSUFFICIENT'
            ? 'Kredit tidak mencukupi'
            : 'Kesalahan server',
        });
      }

      logger.error('💀 AI Job final failure – semua retry habis', {
        jobId: job.id,
        userId,
        tool,
        error: error.message,
      });
    }
  });

  workerInstance.on('error', (error) => {
    logger.error('❌ AI Worker error', { error: error.message });
  });

  workerInstance.on('stalled', (jobId) => {
    logger.warn('⚠️ AI Job stalled', { jobId });
  });

  logger.info('🚀 AI Worker dimulai', {
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY) || 5,
    queue: 'ai-tasks',
  });

  return workerInstance;
}

/**
 * Gracefully close worker (dipanggil saat shutdown).
 */
async function closeAIWorker() {
  if (workerInstance) {
    await workerInstance.close();
    logger.info('✅ AI Worker ditutup');
    workerInstance = null;
  }
}

module.exports = { createAIWorker, closeAIWorker };
