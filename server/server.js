// ============================================================
// ByLian AI – Main Server Entry Point
// Express app + Socket.io + BullMQ worker + Graceful Shutdown
// ============================================================

'use strict';

// ── 0. Load environment variables dari .env ───────────────────
// Path ke .env di root project (satu level di atas server/)
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

// ── 1. Validate env PERTAMA sebelum apapun berjalan ──────────
require('express-async-errors'); // Tangkap async errors otomatis
const { validateEnv } = require('./config/env');
validateEnv();


// ── 2. Imports ────────────────────────────────────────────────
const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const xssClean = require('xss-clean');
const { Server } = require('socket.io');
const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');

const { connectDB } = require('./config/db');
const { redis } = require('./config/redis');
const { aiQueue } = require('./config/bullmq');
const { createAIWorker, closeAIWorker } = require('./queues/aiQueue');
const { globalRateLimit } = require('./middleware/rateLimitRedis');
const { errorHandler } = require('./middleware/errorHandler');
const { authenticate } = require('./middleware/auth');
const { requireRole } = require('./middleware/role');
const logger = require('./utils/logger');
const { sendSuccess } = require('./utils/response');

// ── 3. Route imports ──────────────────────────────────────────
const authRoutes = require('./routes/v1/auth');
const aiRoutes = require('./routes/v1/ai');
const billingRoutes = require('./routes/v1/billing');
const refundRoutes = require('./routes/v1/refund');

// ── 4. Buat Express app ───────────────────────────────────────
const app = express();
const server = http.createServer(app);

// ── 5. Socket.io ─────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Simpan io secara global untuk diakses dari controllers/services
app.set('io', io);
global.io = io;

// ── Socket.io namespace: /user ─────────────────────────────
const userNamespace = io.of('/user');

userNamespace.use(async (socket, next) => {
  // Autentikasi socket dengan token dari cookie atau handshake
  try {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.cookie
      ?.split(';')
      .find((c) => c.trim().startsWith('accessToken='))
      ?.split('=')[1];

    if (!token) return next(new Error('Autentikasi diperlukan'));

    const { verifyAccessToken } = require('./utils/jwt');
    const User = require('./models/User');
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('_id role plan isBanned');

    if (!user || user.isBanned) return next(new Error('User tidak valid'));

    socket.userId = user._id.toString();
    socket.userRole = user.role;
    next();
  } catch {
    next(new Error('Token tidak valid'));
  }
});

userNamespace.on('connection', (socket) => {
  const { userId } = socket;
  logger.info('🔌 User connected to socket', { userId, socketId: socket.id });

  // Join room pribadi user untuk receive targeted events
  socket.join(`user:${userId}`);

  socket.on('disconnect', () => {
    logger.debug('🔌 User disconnected', { userId, socketId: socket.id });
  });

  // Ping/pong untuk keep-alive check
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() });
  });
});

// ── Socket.io namespace: /admin ─────────────────────────────
const adminNamespace = io.of('/admin');

adminNamespace.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Token diperlukan'));

    const { verifyAccessToken } = require('./utils/jwt');
    const User = require('./models/User');
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('_id role');

    if (!user || user.role !== 'admin') return next(new Error('Admin access required'));
    socket.adminId = user._id.toString();
    next();
  } catch {
    next(new Error('Token tidak valid'));
  }
});

adminNamespace.on('connection', (socket) => {
  logger.info('🔌 Admin connected to socket', { adminId: socket.adminId });
  socket.join('admin-room');
  socket.on('disconnect', () => {
    logger.debug('🔌 Admin disconnected');
  });
});

// ── 6. Middleware Stack (order matters!) ──────────────────────

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'fonts.googleapis.com'],
        fontSrc: ["'self'", 'fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', '*.amazonaws.com', '*.cloudfront.net'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'", process.env.FRONTEND_URL],
      },
    },
    crossOriginEmbedderPolicy: false, // dibutuhkan untuk CORS + socket
  })
);

// CORS – hanya izinkan dari FRONTEND_URL
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true, // wajib untuk httpOnly cookie
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Socket-Id'],
  })
);

// Logging HTTP requests via Morgan
app.use(morgan('combined', { stream: logger.stream }));

// Body parsing – PENTING: billing/webhook perlu raw body
// Webhook route menggunakan express.raw() sendiri di routes/v1/billing.js
app.use(
  '/api',
  (req, res, next) => {
    if (req.originalUrl.includes('/billing/webhook')) {
      next(); // Skip JSON parsing untuk webhook
    } else {
      express.json({ limit: '10mb' })(req, res, next);
    }
  }
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(compression());

// Security: sanitize MongoDB queries (NoSQL injection prevention)
app.use(mongoSanitize());

// Security: sanitize XSS
app.use(xssClean());

// Global rate limit
app.use('/api', globalRateLimit);

// ── 7. BullMQ Board (admin only) ──────────────────────────────
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath(process.env.BULL_BOARD_PATH || '/admin/queue');

createBullBoard({
  queues: [new BullMQAdapter(aiQueue)],
  serverAdapter,
});

// Mount BullBoard dengan auth protection
app.use(
  process.env.BULL_BOARD_PATH || '/admin/queue',
  authenticate,
  requireRole('admin'),
  serverAdapter.getRouter()
);

// ── 8. API Routes ─────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/billing', billingRoutes);
app.use('/api/v1/refund', refundRoutes);

// ── 9. Health Check Endpoint ───────────────────────────────────
app.get('/health', async (req, res) => {
  const { getRedisStatus } = require('./config/redis');
  const mongoose = require('mongoose');
  const { getQueueStatus } = require('./config/bullmq');

  const [redisStatus, queueStatus] = await Promise.allSettled([
    getRedisStatus(),
    getQueueStatus(),
  ]);

  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV,
    version: '1.0.0',
    services: {
      mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      redis: redisStatus.status === 'fulfilled' ? redisStatus.value : 'disconnected',
      queue: queueStatus.status === 'fulfilled' ? 'ready' : 'unavailable',
      queueStats: queueStatus.status === 'fulfilled' ? queueStatus.value : null,
    },
  };

  const isHealthy = health.services.mongo === 'connected' && health.services.redis === 'connected';

  return res.status(isHealthy ? 200 : 503).json(health);
});

// ── 10. 404 Handler ──────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan.',
    code: 'NOT_FOUND',
  });
});

// ── 11. Global Error Handler (HARUS di paling akhir!) ─────────
app.use(errorHandler);

// ── 12. Start Server Function ─────────────────────────────────
async function startServer() {
  try {
    // Connect ke MongoDB
    await connectDB();

    // Start HTTP server
    const PORT = parseInt(process.env.PORT) || 5000;
    server.listen(PORT, () => {
      logger.info('🚀 ByLian AI Server berjalan', {
        port: PORT,
        env: process.env.NODE_ENV,
        frontendUrl: process.env.FRONTEND_URL,
      });
    });

    // Start BullMQ Worker
    createAIWorker(io);
    logger.info('✅ BullMQ AI Worker dimulai');

    // Jalankan seed jika SEED=true
    if (process.env.RUN_SEED === 'true') {
      const { runSeeds } = require('./seed/index');
      await runSeeds();
    }
  } catch (error) {
    logger.error('💀 Gagal start server', { error: error.message });
    process.exit(1);
  }
}

// ── 13. Graceful Shutdown ─────────────────────────────────────
async function gracefulShutdown(signal) {
  logger.info(`⚠️ ${signal} diterima. Memulai graceful shutdown...`);

  // Hentikan accept connections baru
  server.close(async () => {
    logger.info('✅ HTTP server ditutup');

    try {
      // 1. Tutup BullMQ worker (tunggu job yang sedang berjalan selesai)
      await closeAIWorker();
      logger.info('✅ BullMQ worker ditutup');

      // 2. Tutup Socket.io
      io.close();
      logger.info('✅ Socket.io ditutup');

      // 3. Tutup koneksi Mongoose
      const mongoose = require('mongoose');
      await mongoose.connection.close(false);
      logger.info('✅ MongoDB koneksi ditutup');

      // 4. Tutup Redis connection
      await redis.quit();
      logger.info('✅ Redis koneksi ditutup');

      logger.info('✅ Graceful shutdown selesai');
      process.exit(0);
    } catch (error) {
      logger.error('❌ Error saat graceful shutdown', { error: error.message });
      process.exit(1);
    }
  });

  // Force shutdown setelah 30 detik
  setTimeout(() => {
    logger.error('💀 Force shutdown – timeout graceful shutdown');
    process.exit(1);
  }, 30000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Tangkap exception yang tidak ditangani
process.on('uncaughtException', (error) => {
  logger.error('💀 Uncaught Exception', { error: error.message, stack: error.stack });
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  logger.error('💀 Unhandled Promise Rejection', { reason: String(reason) });
  gracefulShutdown('unhandledRejection');
});

// ── 14. Start! ────────────────────────────────────────────────
startServer();

module.exports = { app, server, io }; // Export untuk testing
