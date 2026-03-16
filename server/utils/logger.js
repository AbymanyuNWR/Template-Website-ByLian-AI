// ============================================================
// ByLian AI – Winston Logger
// Structured logging dengan daily rotate file
// Format JSON di production, pretty di development
// ============================================================

const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');
const path = require('path');
const fs = require('fs');

// Pastikan direktori log ada
const logDir = process.env.LOG_DIR || 'logs';
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Custom format untuk environment development (lebih mudah dibaca manusia)
const devFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
    return `[${timestamp}] ${level}: ${message}${metaStr}`;
  })
);

// Custom format untuk production (JSON untuk kemudahan parse oleh log aggregator)
const prodFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Transport: file daily rotate untuk semua log level
const dailyRotateFileTransport = new DailyRotateFile({
  filename: path.join(logDir, 'bylianai-%DATE%-combined.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,       // compress log lama
  maxSize: '20m',            // max 20MB per file
  maxFiles: '30d',           // simpan 30 hari
  level: process.env.LOG_LEVEL || 'info',
  format: prodFormat,
});

// Transport: file terpisah khusus error saja
const errorFileTransport = new DailyRotateFile({
  filename: path.join(logDir, 'bylianai-%DATE%-error.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '90d',           // error log disimpan lebih lama: 90 hari
  level: 'error',
  format: prodFormat,
});

// Buat logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: {
    service: 'bylian-ai-server',
    env: process.env.NODE_ENV || 'development',
  },
  transports: [
    // Console transport – selalu aktif
    new winston.transports.Console({
      format: process.env.NODE_ENV === 'production' ? prodFormat : devFormat,
    }),
    // File transports
    dailyRotateFileTransport,
    errorFileTransport,
  ],
  // Tangkap uncaughtException dan unhandledRejection
  exceptionHandlers: [
    new winston.transports.Console({ format: devFormat }),
    new DailyRotateFile({
      filename: path.join(logDir, 'bylianai-%DATE%-exceptions.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '30d',
      format: prodFormat,
    }),
  ],
  rejectionHandlers: [
    new winston.transports.Console({ format: devFormat }),
    new DailyRotateFile({
      filename: path.join(logDir, 'bylianai-%DATE%-rejections.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '30d',
      format: prodFormat,
    }),
  ],
});

/**
 * Helper untuk log HTTP request (digunakan oleh Morgan)
 */
logger.stream = {
  write: (message) => {
    logger.http(message.trim());
  },
};

module.exports = logger;
