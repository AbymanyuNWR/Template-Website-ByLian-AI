// ============================================================
// ByLian AI – AuditLog Model
// Audit trail untuk setiap aksi penting di platform
// Digunakan untuk keamanan, debugging, dan compliance
// ============================================================

const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null untuk aksi sistem
    },
    // Deskripsi singkat aksi
    action: {
      type: String,
      required: true,
      // Contoh: 'USER_LOGIN', 'CREDIT_DEDUCTED', 'REFUND_APPROVED', 'USER_BANNED', dll
    },
    // Resource yang dipengaruhi
    resource: {
      type: String,
      default: null, // Contoh: 'User', 'RefundRequest', 'Subscription'
    },
    resourceId: {
      type: String,
      default: null,
    },
    // Detail tambahan dalam format JSON
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // Info request
    ip: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: null,
    },
    // Level severity: 'info', 'warn', 'critical'
    severity: {
      type: String,
      enum: ['info', 'warn', 'critical'],
      default: 'info',
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ────────────────────────────────────────────────
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ createdAt: -1 });
// TTL index – hapus audit log setelah 90 hari untuk menghemat storage
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

/**
 * Static helper untuk mudah buat audit log baru.
 */
auditLogSchema.statics.log = async function (data) {
  try {
    await this.create(data);
  } catch (error) {
    // Jangan throw – audit log gagal tidak boleh interrupt main flow
    const logger = require('../utils/logger');
    logger.error('❌ Gagal membuat audit log', { error: error.message, data });
  }
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
module.exports = AuditLog;
