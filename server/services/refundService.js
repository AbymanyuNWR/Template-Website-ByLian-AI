// ============================================================
// ByLian AI – Refund Service
// Semua business logic refund ada di sini
// Policy: max 7 hari + creditUsed === 0
// Setiap step dilog ke auditTrail dan dikirim notifikasi real-time
// ============================================================

const mongoose = require('mongoose');
const RefundRequest = require('../models/RefundRequest');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const AuditLog = require('../models/AuditLog');
const { rollbackCreditForRefund } = require('./creditService');
const { stripe } = require('../config/stripe');
const logger = require('../utils/logger');

/**
 * Cek apakah user eligible untuk refund.
 * Kondisi: 1) dalam 7 hari, 2) creditUsed === 0, 3) belum pernah refund
 * @param {string} userId
 * @param {string} subscriptionId
 * @returns {Promise<{eligible: boolean, reason?: string, subscription?: Object}>}
 */
async function checkRefundEligibility(userId, subscriptionId) {
  const subscription = await Subscription.findOne({
    _id: subscriptionId,
    userId,
    status: { $in: ['active', 'canceled'] },
  });

  if (!subscription) {
    return { eligible: false, reason: 'Subscription tidak ditemukan atau tidak aktif' };
  }

  if (subscription.plan === 'free') {
    return { eligible: false, reason: 'Plan Free tidak dapat direfund' };
  }

  if (subscription.amountPaid <= 0) {
    return { eligible: false, reason: 'Tidak ada pembayaran yang dapat direfund' };
  }

  // Cek window 7 hari
  const refundWindowDays = parseInt(process.env.REFUND_WINDOW_DAYS) || 7;
  const deadline = new Date(subscription.createdAt);
  deadline.setDate(deadline.getDate() + refundWindowDays);

  if (new Date() > deadline) {
    return {
      eligible: false,
      reason: `Batas waktu refund adalah ${refundWindowDays} hari setelah pembelian. Permintaan Anda sudah melewati batas waktu.`,
    };
  }

  // Cek creditUsed – harus === 0
  const user = await User.findById(userId).select('creditUsed');
  if (user.creditUsed > 0) {
    return {
      eligible: false,
      reason: `Refund tidak dapat diproses karena kredit sudah digunakan (${user.creditUsed} kredit terpakai). Sesuai kebijakan kami, refund hanya dapat dilakukan jika kredit belum pernah digunakan.`,
    };
  }

  // Cek duplikat request yang masih aktif
  const existingRequest = await RefundRequest.findOne({
    userId,
    subscriptionId,
    status: { $in: ['pending', 'under_review', 'approved', 'processing'] },
  });

  if (existingRequest) {
    return {
      eligible: false,
      reason: 'Anda sudah memiliki permintaan refund yang sedang diproses untuk subscription ini.',
      existingRequestId: existingRequest._id,
    };
  }

  return { eligible: true, subscription, deadline };
}

/**
 * Buat refund request baru.
 * @param {Object} dto
 * @param {string} dto.userId
 * @param {string} dto.subscriptionId
 * @param {string} dto.reason
 * @param {string} dto.proofUrl - URL bukti (opsional)
 * @param {Object} io - Socket.io instance untuk notifikasi
 * @returns {Promise<RefundRequest>}
 */
async function createRefundRequest(dto, io) {
  const { userId, subscriptionId, reason, proofUrl } = dto;

  // Double-check eligibility di server (sudah dicek di controller juga)
  const eligibility = await checkRefundEligibility(userId, subscriptionId);
  if (!eligibility.eligible) {
    const error = new Error(eligibility.reason);
    error.statusCode = 400;
    error.code = 'REFUND_NOT_ELIGIBLE';
    throw error;
  }

  const { subscription } = eligibility;
  const user = await User.findById(userId).select('creditUsed');

  // Hitung deadline eligibility
  const refundWindowDays = parseInt(process.env.REFUND_WINDOW_DAYS) || 7;
  const deadline = new Date(subscription.createdAt);
  deadline.setDate(deadline.getDate() + refundWindowDays);

  // Buat RefundRequest document
  const refundRequest = await RefundRequest.create({
    userId,
    subscriptionId,
    amount: subscription.amountPaid,
    currency: subscription.currency,
    reason,
    proofUrl: proofUrl || null,
    status: 'pending',
    eligibilityDeadline: deadline,
    creditUsedAtRequest: user.creditUsed,
    auditTrail: [
      {
        action: 'CREATED',
        performedBy: userId,
        performedByRole: 'user',
        details: { reason, amount: subscription.amountPaid },
        timestamp: new Date(),
      },
    ],
  });

  // Log audit
  await AuditLog.log({
    userId,
    action: 'REFUND_REQUEST_CREATED',
    resource: 'RefundRequest',
    resourceId: refundRequest._id.toString(),
    metadata: { subscriptionId, amount: subscription.amountPaid },
    severity: 'warn',
  });

  // Emit socket notification ke admin
  if (io) {
    io.of('/admin').emit('new:refund_request', {
      refundId: refundRequest._id,
      userId,
      amount: subscription.amountPaid,
      message: 'Permintaan refund baru masuk',
    });
  }

  logger.info('📋 Refund request dibuat', {
    refundId: refundRequest._id,
    userId,
    subscriptionId,
    amount: subscription.amountPaid,
  });

  return refundRequest;
}

/**
 * Admin approve refund request.
 * Flow: update status → Stripe refund → atomic credit rollback → email → socket
 * CRITICAL: Jika Stripe refund gagal, STATUS TIDAK BERUBAH (bisa retry)
 * @param {string} refundId - RefundRequest ID
 * @param {string} adminId - Admin user ID
 * @param {Object} options
 * @param {string} options.adminNote
 * @param {boolean} options.isPartial - Apakah partial refund
 * @param {number} options.partialAmount - Jumlah partial refund jika isPartial
 * @param {Object} io - Socket.io instance
 */
async function approveRefund(refundId, adminId, options = {}, io) {
  const { adminNote = '', isPartial = false, partialAmount = null } = options;

  const refundRequest = await RefundRequest.findById(refundId).populate('userId subscriptionId');
  if (!refundRequest) {
    const error = new Error('Permintaan refund tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (!['pending', 'under_review'].includes(refundRequest.status)) {
    const error = new Error(`Refund tidak dapat di-approve (status saat ini: ${refundRequest.status})`);
    error.statusCode = 400;
    throw error;
  }

  // Hitung jumlah refund
  const refundAmount = isPartial ? partialAmount : refundRequest.amount;

  // Update status ke 'processing'
  refundRequest.status = 'processing';
  refundRequest.adminNote = adminNote;
  refundRequest.processedBy = adminId;
  refundRequest.isPartialRefund = isPartial;
  refundRequest.partialRefundAmount = isPartial ? partialAmount : null;
  refundRequest.addAuditTrail('ADMIN_APPROVED', adminId, 'admin', {
    adminNote,
    isPartial,
    refundAmount,
  });
  await refundRequest.save();

  try {
    // ── Step 1: Stripe Refund ──────────────────────────
    // Stripe amount dalam currency minor unit (IDR: tidak ada minor unit, pakai amount langsung)
    const stripeRefund = await stripe.refunds.create({
      payment_intent: refundRequest.subscriptionId.stripePaymentIntentId,
      amount: isPartial ? Math.round(partialAmount * 100) : undefined, // undefined = full refund
      reason: 'requested_by_customer',
      metadata: {
        refundRequestId: refundRequest._id.toString(),
        userId: refundRequest.userId._id.toString(),
        adminId,
      },
    });

    refundRequest.stripeRefundId = stripeRefund.id;
    refundRequest.addAuditTrail('STRIPE_REFUND_SUCCESS', adminId, 'system', {
      stripeRefundId: stripeRefund.id,
      amount: refundAmount,
    });

    // ── Step 2: Atomic Credit Rollback ────────────────
    await rollbackCreditForRefund(
      refundRequest.userId._id.toString(),
      refundRequest.subscriptionId.creditAllotted,
      refundRequest._id.toString()
    );

    refundRequest.creditRolledBack = true;
    refundRequest.creditRollbackAmount = refundRequest.subscriptionId.creditAllotted;
    refundRequest.addAuditTrail('CREDIT_ROLLBACK_SUCCESS', adminId, 'system', {
      creditRolledBack: refundRequest.subscriptionId.creditAllotted,
    });

    // ── Step 3: Update status final ──────────────────
    refundRequest.status = 'completed';
    refundRequest.processedAt = new Date();
    refundRequest.addAuditTrail('COMPLETED', adminId, 'system', { refundAmount });
    await refundRequest.save();

    // ── Step 4: Emit socket ke user ───────────────────
    if (io) {
      io.of('/user').to(`user:${refundRequest.userId._id}`).emit('refund:approved', {
        refundId: refundRequest._id,
        amount: refundAmount,
        message: 'Permintaan refund Anda telah disetujui dan sedang diproses.',
      });
    }

    logger.info('✅ Refund berhasil diproses', {
      refundId,
      stripeRefundId: stripeRefund.id,
      amount: refundAmount,
      userId: refundRequest.userId._id,
    });

    return refundRequest;
  } catch (stripeError) {
    // Stripe gagal – rollback status ke under_review untuk bisa di-retry
    refundRequest.status = 'under_review';
    refundRequest.stripeRetryCount += 1;
    refundRequest.addAuditTrail('STRIPE_REFUND_FAILED', adminId, 'system', {
      error: stripeError.message,
      retryCount: refundRequest.stripeRetryCount,
    });
    await refundRequest.save();

    logger.error('❌ Stripe refund gagal (akan bisa di-retry)', {
      refundId,
      error: stripeError.message,
      retryCount: refundRequest.stripeRetryCount,
    });

    const error = new Error(`Stripe refund gagal: ${stripeError.message}. Silakan coba lagi.`);
    error.statusCode = 502;
    throw error;
  }
}

/**
 * Admin reject refund request.
 * @param {string} refundId
 * @param {string} adminId
 * @param {string} reason - Alasan penolakan
 * @param {Object} io - Socket.io
 */
async function rejectRefund(refundId, adminId, reason, io) {
  const refundRequest = await RefundRequest.findById(refundId);
  if (!refundRequest) {
    const error = new Error('Permintaan refund tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (!['pending', 'under_review'].includes(refundRequest.status)) {
    const error = new Error('Refund sudah diproses dan tidak dapat ditolak');
    error.statusCode = 400;
    throw error;
  }

  refundRequest.status = 'rejected';
  refundRequest.adminNote = reason;
  refundRequest.processedBy = adminId;
  refundRequest.processedAt = new Date();
  refundRequest.addAuditTrail('ADMIN_REJECTED', adminId, 'admin', { reason });
  await refundRequest.save();

  // Emit socket ke user
  if (io) {
    io.of('/user').to(`user:${refundRequest.userId}`).emit('refund:rejected', {
      refundId: refundRequest._id,
      reason,
      message: 'Permintaan refund Anda tidak dapat disetujui.',
    });
  }

  await AuditLog.log({
    userId: adminId,
    action: 'REFUND_REJECTED',
    resource: 'RefundRequest',
    resourceId: refundId,
    metadata: { reason },
    severity: 'warn',
  });

  logger.warn('❌ Refund ditolak oleh admin', { refundId, adminId, reason });
  return refundRequest;
}

module.exports = { checkRefundEligibility, createRefundRequest, approveRefund, rejectRefund };
