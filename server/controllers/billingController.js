// ============================================================
// ByLian AI – Billing Controller
// Purchase plan, Stripe webhooks, invoices, usage stats
// ============================================================

const { stripe, PLANS, verifyWebhookSignature } = require('../config/stripe');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const Usage = require('../models/Usage');
const AuditLog = require('../models/AuditLog');
const { addCreditAtomic } = require('../services/creditService');
const { sendInvoiceEmail } = require('../services/emailService');
const { sendSuccess, sendError, parsePagination, paginationMeta } = require('../utils/response');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * GET /api/v1/billing/plans
 * Ambil semua rencana yang tersedia
 */
async function getPlans(req, res) {
  return sendSuccess(res, { data: { plans: Object.values(PLANS) } });
}

/**
 * POST /api/v1/billing/checkout
 * Buat Stripe Checkout Session untuk upgrade plan
 */
async function createCheckout(req, res) {
  const { planId } = req.body;
  const user = req.user;

  const plan = PLANS[planId];
  if (!plan || !plan.stripePriceId) {
    throw new AppError('Plan tidak valid atau tidak tersedia saat ini.', 400, 'INVALID_PLAN');
  }

  if (user.plan === planId) {
    throw new AppError('Anda sudah berlangganan plan ini.', 400, 'ALREADY_ON_PLAN');
  }

  // Buat atau dapatkan Stripe customer
  let stripeCustomerId = null;
  const existingSub = await Subscription.findOne({ userId: user._id, stripeCustomerId: { $ne: null } });

  if (existingSub?.stripeCustomerId) {
    stripeCustomerId = existingSub.stripeCustomerId;
  } else {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name,
      metadata: { userId: user._id.toString() },
    });
    stripeCustomerId = customer.id;
  }

  // Buat checkout session
  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    payment_method_types: ['card'],
    line_items: [
      {
        price: plan.stripePriceId,
        quantity: 1,
      },
    ],
    mode: 'subscription',
    success_url: `${process.env.FRONTEND_URL}/billing?session_id={CHECKOUT_SESSION_ID}&status=success`,
    cancel_url: `${process.env.FRONTEND_URL}/billing?status=canceled`,
    metadata: {
      userId: user._id.toString(),
      planId,
    },
    subscription_data: {
      metadata: {
        userId: user._id.toString(),
        planId,
      },
    },
    // Localization
    locale: 'id',
  });

  logger.info('💳 Stripe checkout session dibuat', {
    userId: user._id,
    planId,
    sessionId: session.id,
  });

  return sendSuccess(res, {
    message: 'Sesi pembayaran berhasil dibuat.',
    data: { checkoutUrl: session.url, sessionId: session.id },
  });
}

/**
 * POST /api/v1/billing/webhook
 * Handle Stripe webhook events
 * PENTING: Endpoint ini tidak menggunakan auth middleware
 * dan butuh raw body (bukan parsed JSON)
 */
async function handleWebhook(req, res) {
  const signature = req.headers['stripe-signature'];
  let event;

  try {
    event = verifyWebhookSignature(req.body, signature);
  } catch (error) {
    logger.warn('❌ Stripe webhook signature invalid', { error: error.message });
    return res.status(400).json({ error: error.message });
  }

  logger.info('📨 Stripe webhook diterima', { type: event.type });

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;

      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;

      default:
        logger.debug('Stripe event tidak dihandle', { type: event.type });
    }

    // Selalu kembalikan 200 ke Stripe
    res.json({ received: true });
  } catch (error) {
    logger.error('❌ Error handling Stripe webhook', {
      type: event.type,
      error: error.message,
    });
    // Masih return 200 agar Stripe tidak retry untuk error logic
    res.json({ received: true, error: error.message });
  }
}

async function handleCheckoutCompleted(session) {
  const { userId, planId } = session.metadata;
  if (!userId || !planId) return;

  const plan = PLANS[planId];
  if (!plan) return;

  const user = await User.findById(userId);
  if (!user) return;

  // Idempotency check – cek jika session sudah diproses
  const existing = await Subscription.findOne({
    'metadata.checkoutSessionId': session.id,
  });
  if (existing) {
    logger.warn('⚠️ Webhook idempotency – session sudah diproses', { sessionId: session.id });
    return;
  }

  // Update user plan
  await User.findByIdAndUpdate(userId, {
    plan: planId,
    creditUsed: 0, // reset usage untuk cycle baru
  });

  // Tambah credit
  if (plan.creditPerMonth > 0) {
    await addCreditAtomic(userId, plan.creditPerMonth, 'purchase');
  }

  // Invoice number
  const invoiceNumber = `INV-${Date.now()}-${userId.slice(-6).toUpperCase()}`;

  // Simpan subscription record
  const subscription = await Subscription.create({
    userId,
    plan: planId,
    status: 'active',
    stripeCustomerId: session.customer,
    stripeSubscriptionId: session.subscription,
    stripePriceId: plan.stripePriceId,
    stripePaymentIntentId: session.payment_intent,
    amountPaid: plan.priceIDR,
    creditAllotted: plan.creditPerMonth,
    periodStart: new Date(),
    periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    invoiceNumber,
    metadata: { checkoutSessionId: session.id },
  });

  await AuditLog.log({
    userId,
    action: 'SUBSCRIPTION_ACTIVATED',
    resource: 'Subscription',
    resourceId: subscription._id.toString(),
    metadata: { planId, amount: plan.priceIDR },
    severity: 'info',
  });

  // Emit socket notification ke user
  const io = global.io;
  if (io) {
    io.of('/user').to(`user:${userId}`).emit('subscription:activated', {
      plan: planId,
      message: `Selamat! Anda telah upgrade ke plan ${plan.name}.`,
    });
  }

  // Kirim invoice email
  const userFull = await User.findById(userId);
  sendInvoiceEmail(userFull, subscription, null).catch((err) => {
    logger.error('Gagal kirim invoice email', { error: err.message });
  });

  logger.info('✅ Subscription aktivasi berhasil', { userId, planId });
}

async function handleSubscriptionUpdated(subscription) {
  await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: subscription.id },
    { status: subscription.status, cancelAtPeriodEnd: subscription.cancel_at_period_end }
  );
}

async function handleSubscriptionDeleted(subscription) {
  const sub = await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: subscription.id },
    { status: 'canceled', canceledAt: new Date() },
    { new: true }
  );

  if (sub) {
    await User.findByIdAndUpdate(sub.userId, { plan: 'free' });
    logger.info('✅ Subscription dibatalkan', { subscriptionId: subscription.id });
  }
}

async function handlePaymentFailed(invoice) {
  await Subscription.findOneAndUpdate(
    { stripeCustomerId: invoice.customer },
    { status: 'past_due' }
  );
  logger.warn('⚠️ Pembayaran gagal', { customer: invoice.customer });
}

/**
 * GET /api/v1/billing/subscriptions
 * Riwayat subscription user
 */
async function getSubscriptions(req, res) {
  const { page, limit, skip } = parsePagination(req.query);

  const [subscriptions, total] = await Promise.all([
    Subscription.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Subscription.countDocuments({ userId: req.user._id }),
  ]);

  return sendSuccess(res, {
    data: { subscriptions },
    meta: paginationMeta({ total, page, limit }),
  });
}

/**
 * GET /api/v1/billing/usage
 * Statistik penggunaan AI user
 */
async function getUsageStats(req, res) {
  const { period = '7d' } = req.query;
  const userId = req.user._id;

  const periods = { '7d': 7, '30d': 30, '90d': 90 };
  const days = periods[period] || 7;
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const startDateStr = startDate.toISOString().split('T')[0];

  const [dailyStats, toolStats, totalStats] = await Promise.all([
    // Usage per hari
    Usage.aggregate([
      { $match: { userId, date: { $gte: startDateStr }, status: 'success' } },
      { $group: { _id: '$date', tokens: { $sum: '$totalTokens' }, credits: { $sum: '$creditDeducted' }, requests: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    // Usage per tool
    Usage.aggregate([
      { $match: { userId, date: { $gte: startDateStr }, status: 'success' } },
      { $group: { _id: '$tool', tokens: { $sum: '$totalTokens' }, credits: { $sum: '$creditDeducted' }, requests: { $sum: 1 } } },
      { $sort: { requests: -1 } },
    ]),
    // Total
    Usage.aggregate([
      { $match: { userId, date: { $gte: startDateStr }, status: 'success' } },
      { $group: { _id: null, totalTokens: { $sum: '$totalTokens' }, totalCredits: { $sum: '$creditDeducted' }, totalRequests: { $sum: 1 } } },
    ]),
  ]);

  return sendSuccess(res, {
    data: {
      dailyStats,
      toolStats,
      summary: totalStats[0] || { totalTokens: 0, totalCredits: 0, totalRequests: 0 },
      currentCredit: req.user.credit,
    },
  });
}

module.exports = { getPlans, createCheckout, handleWebhook, getSubscriptions, getUsageStats };
