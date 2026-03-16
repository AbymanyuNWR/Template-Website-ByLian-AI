// ============================================================
// ByLian AI – Refund Routes
// ============================================================

const express = require('express');
const router = express.Router();
const { 
  checkEligibility, 
  createRequest, 
  getUserRefunds, 
  getRefundDetail,
  adminListRefunds,
  adminApproveRefund,
  adminRejectRefund,
} = require('../../controllers/refundController');
const { authenticate } = require('../../middleware/auth');
const { requireRole } = require('../../middleware/role');
const { validate, schemas } = require('../../middleware/validate');

router.use(authenticate);

// User routes
router.get('/eligibility/:subscriptionId', checkEligibility);
router.post('/', validate(schemas.createRefund), createRequest);
router.get('/', getUserRefunds);
router.get('/:id', getRefundDetail);

// Admin routes
router.get('/admin/list', requireRole('admin'), adminListRefunds);
router.put('/admin/:id/approve', requireRole('admin'), validate(schemas.approveRefund), adminApproveRefund);
router.put('/admin/:id/reject', requireRole('admin'), validate(schemas.rejectRefund), adminRejectRefund);

module.exports = router;
