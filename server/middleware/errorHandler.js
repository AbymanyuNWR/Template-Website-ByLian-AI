// ============================================================
// ByLian AI – Global Error Handler Middleware
// Harus didaftarkan setelah semua route lainnya
// Tangkap semua error yang di-throw dari controller/service
// Structured logging dengan Winston + consistent response format
// ============================================================

const logger = require('../utils/logger');
const { sendError } = require('../utils/response');

/**
 * Global error handler Express.
 * Parameter 4 (err, req, res, next) adalah signature wajib Express.
 */
function errorHandler(err, req, res, next) {
  // Log error dengan konteks request lengkap
  const logData = {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userId: req.user?._id?.toString() || 'anonymous',
    statusCode: err.statusCode || 500,
  };

  // Error 5xx: log sebagai error, 4xx: log sebagai warn
  if ((err.statusCode || 500) >= 500) {
    logger.error('❌ Unhandled Error', logData);
  } else {
    logger.warn('⚠️ Request Error', logData);
  }

  // ── Mongoose Validation Error ──────────────────────────
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, {
      message: 'Data yang dikirim tidak valid',
      statusCode: 422,
      errors,
      code: 'VALIDATION_ERROR',
    });
  }

  // ── Mongoose CastError (ID tidak valid) ───────────────
  if (err.name === 'CastError') {
    return sendError(res, {
      message: 'Format ID tidak valid',
      statusCode: 400,
      code: 'INVALID_ID',
    });
  }

  // ── Mongoose Duplicate Key Error ───────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    const fieldMap = {
      email: 'Email',
      referralCode: 'Kode referral',
      stripeSubscriptionId: 'Subscription ID',
      shareKey: 'Share key',
    };
    const fieldName = fieldMap[field] || field;
    return sendError(res, {
      message: `${fieldName} sudah terdaftar. Gunakan yang lain.`,
      statusCode: 409,
      code: 'DUPLICATE_KEY',
    });
  }

  // ── JWT Errors ─────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, {
      message: 'Token tidak valid. Silakan login kembali.',
      statusCode: 401,
      code: 'TOKEN_INVALID',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, {
      message: 'Sesi Anda telah berakhir. Silakan login kembali.',
      statusCode: 401,
      code: 'TOKEN_EXPIRED',
    });
  }

  // ── Multer File Upload Errors ──────────────────────────
  if (err.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, {
      message: `Ukuran file terlalu besar. Maksimal ${(parseInt(process.env.MAX_FILE_SIZE) || 10485760) / 1024 / 1024}MB.`,
      statusCode: 413,
      code: 'FILE_TOO_LARGE',
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return sendError(res, {
      message: 'Field file tidak diizinkan.',
      statusCode: 400,
      code: 'UNEXPECTED_FILE',
    });
  }

  // ── Custom Application Errors ──────────────────────────
  if (err.statusCode) {
    return sendError(res, {
      message: err.message || 'Terjadi kesalahan',
      statusCode: err.statusCode,
      code: err.code || 'APP_ERROR',
    });
  }

  // ── Fallback: Internal Server Error ───────────────────
  // Di production, jangan expose detail error ke user
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan internal. Tim kami sudah notifikasi. Mohon coba lagi nanti.'
      : err.message || 'Internal Server Error';

  return sendError(res, {
    message,
    statusCode: 500,
    code: 'INTERNAL_ERROR',
  });
}

/**
 * Custom error class untuk application-level errors.
 * Usage: throw new AppError('Pesan error', 400, 'ERROR_CODE')
 */
class AppError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true; // bisa dibedakan dari programming errors
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { errorHandler, AppError };
