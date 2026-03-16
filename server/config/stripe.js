// ============================================================
// ByLian AI – Stripe Client Configuration
// Payment processing dengan webhook verification
// ============================================================

const Stripe = require('stripe');
const logger = require('../utils/logger');

// Inisialisasi Stripe dengan API version terbaru
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-04-10',
  // Timeout untuk Stripe API calls
  timeout: 30000,
  // Automatic retries untuk network errors
  maxNetworkRetries: 3,
  // Telemetry dimatikan untuk privacy
  telemetry: false,
});

/**
 * Daftar plan yang tersedia dengan harga dalam IDR.
 * Price ID dari Stripe Dashboard.
 */
const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    priceIDR: 0,
    stripePriceId: null,
    creditPerMonth: parseInt(process.env.FREE_PLAN_MONTHLY_CREDIT) || 100,
    dailyTokenLimit: 50000,
    features: [
      '100 credit/bulan',
      'Semua AI tools',
      'Riwayat chat 30 hari',
      'API access terbatas',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceIDR: 149000,
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID,
    creditPerMonth: -1, // -1 = unlimited
    dailyTokenLimit: parseInt(process.env.PRO_DAILY_TOKEN_LIMIT) || 100000,
    features: [
      'Unlimited chat',
      '100.000 token/hari',
      'Prioritas queue AI',
      'Riwayat chat selamanya',
      'API access full',
      'Export PDF',
      'Priority support',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    priceIDR: 0, // custom pricing
    stripePriceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    creditPerMonth: -1, // unlimited
    dailyTokenLimit: -1, // unlimited
    features: [
      'Semua fitur Pro',
      'Token unlimited',
      'Team workspace',
      'GPT-4o model',
      'Custom AI model',
      'SLA 99.9%',
      'Dedicated support',
      'Custom billing',
    ],
  },
};

/**
 * Verifikasi webhook signature dari Stripe.
 * Throw error jika signature tidak valid (request bukan dari Stripe).
 * @param {Buffer} rawBody - Request body mentah (JANGAN parse dulu)
 * @param {string} signature - Header 'stripe-signature'
 * @returns {Stripe.Event} - Event Stripe yang sudah diverifikasi
 */
function verifyWebhookSignature(rawBody, signature) {
  try {
    return stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    logger.error('❌ Stripe webhook signature tidak valid', { error: error.message });
    throw new Error(`Stripe webhook signature tidak valid: ${error.message}`);
  }
}

module.exports = { stripe, PLANS, verifyWebhookSignature };
