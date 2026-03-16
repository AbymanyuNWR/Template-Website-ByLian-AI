// ============================================================
// ByLian AI – RefundRequest Model
// Sistem refund super ketat untuk produk digital
// Policy: Max 7 hari + creditUsed === 0
// Setiap step perubahan status dicatat di auditTrail
// ============================================================

const mongoose = require('mongoose');

// Schema untuk audit trail setiap langkah refund
const auditTrailSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      // Contoh: 'CREATED', 'ADMIN_APPROVED', 'STRIPE_REFUND_SUCCESS', 'CREDIT_ROLLBACK', dll
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    performedByRole: {
      type: String,
      enum: ['user', 'admin', 'system'],
      default: 'system',
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const refundRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: true,
    },
    // Jumlah refund yang diminta (dalam IDR, bukan cent)
    amount: {
      type: Number,
      required: true,
      min: [1, 'Jumlah refund harus lebih dari 0'],
    },
    currency: {
      type: String,
      default: 'idr',
    },
    // Alasan refund dari user
    reason: {
      type: String,
      required: [true, 'Alasan refund harus diisi'],
      maxlength: [2000, 'Alasan maksimal 2000 karakter'],
    },
    // Bukti pendukung (URL file yang diupload ke S3)
    proofUrl: {
      type: String,
      default: null,
    },
    // Status refund – lifecycle lengkap
    status: {
      type: String,
      enum: [
        'pending',       // Baru dibuat, menunggu review admin
        'under_review',  // Admin sedang mereview
        'approved',      // Admin approve, menunggu Stripe process
        'processing',    // Stripe refund sedang diproses
        'completed',     // Selesai – kredit & uang sudah dikembalikan
        'rejected',      // Admin tolak
        'auto_rejected', // Sistem auto-tolak (creditUsed > 0 atau lewat 7 hari)
        'failed',        // Stripe refund gagal (akan di-retry)
      ],
      default: 'pending',
    },
    // Catatan dari admin saat approve/reject
    adminNote: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    // Stripe refund ID setelah diproses
    stripeRefundId: {
      type: String,
      default: null,
    },
    // Apakah credit sudah di-rollback secara atomic?
    creditRolledBack: {
      type: Boolean,
      default: false,
    },
    creditRollbackAmount: {
      type: Number,
      default: 0,
    },
    // Untuk partial refund (jika ada)
    isPartialRefund: {
      type: Boolean,
      default: false,
    },
    partialRefundAmount: {
      type: Number,
      default: null,
    },
    // Retry count untuk Stripe refund yang gagal
    stripeRetryCount: {
      type: Number,
      default: 0,
    },
    // Audit trail – setiap action dicatat
    auditTrail: {
      type: [auditTrailSchema],
      default: [],
    },
    // Deadline eligibility: 7 hari dari tanggal purchase
    eligibilityDeadline: {
      type: Date,
      required: true,
    },
    // Snapshot creditUsed saat request dibuat
    creditUsedAtRequest: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ────────────────────────────────────────────────
refundRequestSchema.index({ userId: 1, createdAt: -1 });
refundRequestSchema.index({ status: 1 });
refundRequestSchema.index({ subscriptionId: 1 });
// Prevent duplicate refund request untuk subscription yang sama
refundRequestSchema.index(
  { userId: 1, subscriptionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'under_review', 'approved', 'processing'] },
    },
  }
);

// ── Method: Tambah audit trail entry ──────────────────────
refundRequestSchema.methods.addAuditTrail = function (action, performedBy, performedByRole, details = {}) {
  this.auditTrail.push({
    action,
    performedBy,
    performedByRole,
    details,
    timestamp: new Date(),
  });
};

// ── Virtual: Apakah masih dalam window refund? ────────────
refundRequestSchema.virtual('isWithinWindow').get(function () {
  return new Date() <= new Date(this.eligibilityDeadline);
});

const RefundRequest = mongoose.model('RefundRequest', refundRequestSchema);
module.exports = RefundRequest;
