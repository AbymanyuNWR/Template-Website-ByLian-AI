// ============================================================
// ByLian AI – Billing Routes
// ============================================================

const express = require('express');
const router = express.Router();
const { getPlans, createCheckout, handleWebhook, getSubscriptions, getUsageStats } = require('../../controllers/billingController');
const { authenticate } = require('../../middleware/auth');

// Stripe webhook – raw body, TANPA auth middleware
// express.raw harus didaftarkan di sini atau di server.js
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

// Public
router.get('/plans', getPlans);

// Protected
router.use(authenticate);
router.post('/checkout', createCheckout);
router.get('/subscriptions', getSubscriptions);
router.get('/usage', getUsageStats);

module.exports = router;
