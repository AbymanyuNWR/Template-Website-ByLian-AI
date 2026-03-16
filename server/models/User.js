// ============================================================
// ByLian AI – User Model
// Model utama untuk semua user platform
// Includes: auth, credit, subscription, team, referral, API key
// ============================================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Nama harus diisi'],
      trim: true,
      maxlength: [100, 'Nama maksimal 100 karakter'],
    },
    email: {
      type: String,
      required: [true, 'Email harus diisi'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Format email tidak valid'],
    },
    password: {
      type: String,
      minlength: [8, 'Password minimal 8 karakter'],
      select: false, // tidak ikut di query default
    },
    avatar: {
      type: String,
      default: null,
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio maksimal 500 karakter'],
      default: '',
    },

    // ── Role & Status ─────────────────────────────────────
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    banReason: {
      type: String,
      default: null,
    },

    // ── Plan & Subscription ───────────────────────────────
    plan: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
    },

    // ── Credit System ─────────────────────────────────────
    credit: {
      type: Number,
      default: 100,  // Free plan default: 100 credit
      min: 0,
    },
    creditUsed: {
      type: Number,
      default: 0,    // Jumlah kredit yang sudah digunakan (untuk refund check)
      min: 0,
    },
    creditResetAt: {
      type: Date,
      default: () => {
        // Reset tanggal 1 bulan ke depan
        const date = new Date();
        date.setMonth(date.getMonth() + 1);
        date.setDate(1);
        date.setHours(0, 0, 0, 0);
        return date;
      },
    },
    dailyTokenUsed: {
      type: Number,
      default: 0,
    },
    dailyTokenResetAt: {
      type: Date,
      default: () => {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() + 1);
        return date;
      },
    },

    // ── Authentication Tokens ─────────────────────────────
    refreshToken: {
      type: String,
      select: false,
      default: null,
    },
    emailVerifyToken: {
      type: String,
      select: false,
      default: null,
    },
    emailVerifyExpires: {
      type: Date,
      select: false,
      default: null,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
      default: null,
    },

    // ── API Key ───────────────────────────────────────────
    apiKey: {
      type: String,
      select: false,
      default: null,
    },
    apiKeyCreatedAt: {
      type: Date,
      default: null,
    },

    // ── Referral ──────────────────────────────────────────
    referralCode: {
      type: String,
      unique: true,
      sparse: true, // unique hanya untuk non-null values
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    referralBonusCredit: {
      type: Number,
      default: 0,
    },

    // ── OAuth ─────────────────────────────────────────────
    googleId: {
      type: String,
      default: null,
    },
    oauthProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },

    // ── Team ─────────────────────────────────────────────
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeamWorkspace',
      default: null,
    },

    // ── Activity ─────────────────────────────────────────
    lastLoginAt: {
      type: Date,
      default: null,
    },
    lastLoginIp: {
      type: String,
      default: null,
    },

    // ── Preferences ──────────────────────────────────────
    preferences: {
      language: { type: String, default: 'id' },
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'dark' },
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ────────────────────────────────────────────────
userSchema.index({ email: 1 });
userSchema.index({ referralCode: 1 });
userSchema.index({ teamId: 1 });
userSchema.index({ googleId: 1 });
userSchema.index({ createdAt: -1 });

// ── Virtual: Apakah credit habis? ─────────────────────────
userSchema.virtual('isCreditEmpty').get(function () {
  return this.credit <= 0 && this.plan === 'free';
});

// ── Pre-save Hook: Hash password sebelum simpan ────────────
userSchema.pre('save', async function (next) {
  // Skip jika password tidak dimodifikasi
  if (!this.isModified('password') || !this.password) return next();

  const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 10;
  this.password = await bcrypt.hash(this.password, rounds);
  next();
});

// ── Method: Compare password ──────────────────────────────
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

// ── Method: Generate referral code unik ──────────────────
userSchema.methods.generateReferralCode = function () {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'BY';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  this.referralCode = code;
  return code;
};

// ── Static: Apakah user berhak refund? ───────────────────
userSchema.statics.checkRefundEligibility = async function (userId) {
  const user = await this.findById(userId);
  if (!user) return { eligible: false, reason: 'User tidak ditemukan' };
  if (user.creditUsed > 0) return { eligible: false, reason: 'Kredit sudah pernah digunakan' };
  return { eligible: true };
};

const User = mongoose.model('User', userSchema);
module.exports = User;
