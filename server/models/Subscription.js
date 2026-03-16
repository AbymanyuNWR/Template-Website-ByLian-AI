// ============================================================
// ByLian AI – Subscription Model
// Record subscription Stripe dan status plan user
// ============================================================

const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'canceled', 'past_due', 'unpaid', 'trialing', 'incomplete'],
      default: 'active',
    },
    // Stripe IDs
    stripeCustomerId: {
      type: String,
      default: null,
    },
    stripeSubscriptionId: {
      type: String,
      unique: true,
      sparse: true,
      default: null,
    },
    stripePriceId: {
      type: String,
      default: null,
    },
    stripePaymentIntentId: {
      type: String,
      default: null,
    },
    // Jumlah yang dibayar (dalam IDR)
    amountPaid: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'idr',
    },
    // Credit cycle
    creditAllotted: {
      type: Number,
      default: 100, // Free plan: 100 credit
    },
    creditUsedThisCycle: {
      type: Number,
      default: 0,
    },
    // Periode aktif
    periodStart: {
      type: Date,
      default: Date.now,
    },
    periodEnd: {
      type: Date,
      default: null,
    },
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    canceledAt: {
      type: Date,
      default: null,
    },
    // Invoice PDF URL setelah dibuat
    invoiceUrl: {
      type: String,
      default: null,
    },
    invoiceNumber: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

subscriptionSchema.index({ userId: 1, createdAt: -1 });
subscriptionSchema.index({ stripeCustomerId: 1 });
subscriptionSchema.index({ status: 1 });

// Virtual: Apakah subscription masih aktif?
subscriptionSchema.virtual('isActive').get(function () {
  return this.status === 'active' || this.status === 'trialing';
});

const Subscription = mongoose.model('Subscription', subscriptionSchema);
module.exports = Subscription;
