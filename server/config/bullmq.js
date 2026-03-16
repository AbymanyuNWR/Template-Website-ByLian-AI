// ============================================================
// ByLian AI – BullMQ Queue Configuration
// Queue management untuk AI background jobs
// Priority: high(chat) > medium(content) > low(document)
// ============================================================

const { Queue, QueueEvents } = require('bullmq');
const { bullMQRedisClient } = require('./redis');
const logger = require('../utils/logger');

// Nama queue AI tasks
const AI_QUEUE_NAME = 'ai-tasks';

// Default job options yang berlaku untuk semua job
const DEFAULT_JOB_OPTIONS = {
  attempts: parseInt(process.env.QUEUE_MAX_RETRIES) || 3,
  backoff: {
    type: 'exponential',
    delay: 1000, // mulai 1s, lalu 2s, 4s
  },
  removeOnComplete: {
    count: 100,   // simpan 100 job completed terakhir
    age: 86400,   // hapus setelah 24 jam
  },
  removeOnFail: {
    count: 500,   // simpan 500 job failed
    age: 604800,  // simpan 7 hari untuk debugging
  },
};

// Priority levels – semakin kecil angka, semakin tinggi prioritas
const PRIORITY = {
  HIGH: 1,    // Chat – user menunggu response langsung
  MEDIUM: 2,  // Content generation – tidak secepat chat
  LOW: 3,     // Document analysis, batch jobs
};

// Buat Queue instance
const aiQueue = new Queue(AI_QUEUE_NAME, {
  connection: bullMQRedisClient,
  defaultJobOptions: DEFAULT_JOB_OPTIONS,
});

// Queue Events untuk monitoring
const aiQueueEvents = new QueueEvents(AI_QUEUE_NAME, {
  connection: bullMQRedisClient,
});

// Event listener untuk monitoring
aiQueueEvents.on('completed', ({ jobId, returnvalue }) => {
  logger.info('✅ AI Queue job selesai', { jobId, returnvalue });
});

aiQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error('❌ AI Queue job gagal', { jobId, failedReason });
});

aiQueueEvents.on('stalled', ({ jobId }) => {
  logger.warn('⚠️ AI Queue job stalled', { jobId });
});

/**
 * Tambah job AI ke queue dengan priority.
 * @param {string} jobName - Nama job (contoh: 'chat', 'content', 'document')
 * @param {object} data - Data job
 * @param {number} priority - Priority level (1=high, 2=medium, 3=low)
 * @returns {Promise<Job>}
 */
async function addAIJob(jobName, data, priority = PRIORITY.MEDIUM) {
  const job = await aiQueue.add(jobName, data, {
    priority,
    ...DEFAULT_JOB_OPTIONS,
  });

  logger.info('📥 AI job ditambahkan ke queue', {
    jobId: job.id,
    jobName,
    priority,
    userId: data.userId,
  });

  return job;
}

/**
 * Get status queue untuk healthcheck dan admin panel.
 */
async function getQueueStatus() {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    aiQueue.getWaitingCount(),
    aiQueue.getActiveCount(),
    aiQueue.getCompletedCount(),
    aiQueue.getFailedCount(),
    aiQueue.getDelayedCount(),
  ]);

  return { waiting, active, completed, failed, delayed };
}

module.exports = { aiQueue, aiQueueEvents, addAIJob, getQueueStatus, PRIORITY };
