// ============================================================
// ByLian AI – Refund Controller
// Endpoints untuk user request, admin approve/reject refund
// ============================================================

const RefundRequest = require('../models/RefundRequest');
const { checkRefundEligibility, createRefundRequest, approveRefund, rejectRefund } = require('../services/refundService');
const { sendRefundApprovedEmail, sendRefundRejectedEmail } = require('../services/emailService');
const User = require('../models/User');
const { sendSuccess, sendError, parsePagination, paginationMeta } = require('../utils/response');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * GET /api/v1/refund/eligibility/:subscriptionId
 * Cek apakah user eligible untuk refund
 */
async function checkEligibility(req, res) {
  const { subscriptionId } = req.params;
  const userId = req.user._id.toString();

  const result = await checkRefundEligibility(userId, subscriptionId);

  return sendSuccess(res, {
    data: {
      eligible: result.eligible,
      reason: result.eligible ? null : result.reason,
      deadline: result.deadline || null,
    },
  });
}

/**
 * POST /api/v1/refund
 * User buat refund request
 */
async function createRequest(req, res) {
  const { subscriptionId, reason, proofUrl } = req.body;
  const userId = req.user._id.toString();
  const io = req.app.get('io');

  const refundRequest = await createRefundRequest(
    { userId, subscriptionId, reason, proofUrl },
    io
  );

  return sendSuccess(res, {
    message: 'Permintaan refund Anda berhasil diajukan. Tim admin akan meninjaunya dalam 1-3 hari kerja.',
    statusCode: 201,
    data: { refundRequest },
  });
}

/**
 * GET /api/v1/refund
 * Ambil semua refund request milik user
 */
async function getUserRefunds(req, res) {
  const { page, limit, skip } = parsePagination(req.query);

  const [refunds, total] = await Promise.all([
    RefundRequest.find({ userId: req.user._id })
      .populate('subscriptionId', 'plan amountPaid periodStart invoiceNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-auditTrail'), // exclude audit trail untuk response user
    RefundRequest.countDocuments({ userId: req.user._id }),
  ]);

  return sendSuccess(res, {
    data: { refunds },
    meta: paginationMeta({ total, page, limit }),
  });
}

/**
 * GET /api/v1/refund/:id
 * Detail refund request (user hanya bisa lihat miliknya sendiri)
 */
async function getRefundDetail(req, res) {
  const refund = await RefundRequest.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).populate('subscriptionId', 'plan amountPaid invoiceNumber');

  if (!refund) {
    throw new AppError('Permintaan refund tidak ditemukan', 404);
  }

  return sendSuccess(res, { data: { refund } });
}

/**
 * GET /api/v1/admin/refund
 * Admin: List semua refund requests dengan filter
 */
async function adminListRefunds(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const { status, search } = req.query;

  const query = {};
  if (status) query.status = status;
  if (search) {
    // Search by user email atau alasan
    const users = await User.find({ email: { $regex: search, $options: 'i' } }).select('_id');
    query.$or = [
      { userId: { $in: users.map((u) => u._id) } },
      { reason: { $regex: search, $options: 'i' } },
    ];
  }

  const [refunds, total] = await Promise.all([
    RefundRequest.find(query)
      .populate('userId', 'name email plan')
      .populate('subscriptionId', 'plan amountPaid invoiceNumber')
      .populate('processedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    RefundRequest.countDocuments(query),
  ]);

  return sendSuccess(res, {
    data: { refunds },
    meta: paginationMeta({ total, page, limit }),
  });
}

/**
 * PUT /api/v1/admin/refund/:id/approve
 * Admin: Approve dan proses refund
 */
async function adminApproveRefund(req, res) {
  const { id } = req.params;
  const { adminNote, isPartial, partialAmount } = req.body;
  const adminId = req.user._id.toString();
  const io = req.app.get('io');

  const refund = await approveRefund(
    id,
    adminId,
    { adminNote, isPartial, partialAmount },
    io
  );

  // Kirim email notifikasi ke user
  const user = await User.findById(refund.userId);
  if (user) {
    sendRefundApprovedEmail(user, refund).catch((err) => {
      logger.error('Gagal kirim refund approved email', { error: err.message });
    });
  }

  return sendSuccess(res, {
    message: 'Refund berhasil diproses. Dana akan dikembalikan dalam 5-10 hari kerja.',
    data: { refund },
  });
}

/**
 * PUT /api/v1/admin/refund/:id/reject
 * Admin: Tolak refund request
 */
async function adminRejectRefund(req, res) {
  const { id } = req.params;
  const { adminNote } = req.body;
  const adminId = req.user._id.toString();
  const io = req.app.get('io');

  const refund = await rejectRefund(id, adminId, adminNote, io);

  // Kirim email notifikasi
  const user = await User.findById(refund.userId);
  if (user) {
    sendRefundRejectedEmail(user, refund, adminNote).catch((err) => {
      logger.error('Gagal kirim refund rejected email', { error: err.message });
    });
  }

  return sendSuccess(res, {
    message: 'Permintaan refund berhasil ditolak.',
    data: { refund },
  });
}

module.exports = {
  checkEligibility,
  createRequest,
  getUserRefunds,
  getRefundDetail,
  adminListRefunds,
  adminApproveRefund,
  adminRejectRefund,
};
