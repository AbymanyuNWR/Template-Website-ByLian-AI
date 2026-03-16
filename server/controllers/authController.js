// ============================================================
// ByLian AI – Auth Controller
// Register, Login, Logout, Refresh, Forgot/Reset Password
// OAuth Google handler
// ============================================================

const crypto = require('crypto');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const AuditLog = require('../models/AuditLog');
const { signAccessToken, signRefreshToken, setCookies, clearCookies } = require('../utils/jwt');
const { sendSuccess, sendError } = require('../utils/response');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService');
const { addCreditAtomic } = require('../services/creditService');
const logger = require('../utils/logger');

/**
 * POST /api/v1/auth/register
 * Daftarkan user baru
 */
async function register(req, res) {
  const { name, email, password, referralCode } = req.body;

  // Cek apakah email sudah terdaftar
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return sendError(res, {
      message: 'Email sudah terdaftar. Silakan gunakan email lain atau login.',
      statusCode: 409,
      code: 'EMAIL_EXISTS',
    });
  }

  // Cari referrer jika ada kode referral
  let referrer = null;
  if (referralCode) {
    referrer = await User.findOne({ referralCode: referralCode.toUpperCase() });
    if (!referrer) {
      return sendError(res, {
        message: 'Kode referral tidak valid.',
        statusCode: 400,
        code: 'INVALID_REFERRAL_CODE',
      });
    }
  }

  // Buat user baru
  const user = new User({
    name,
    email,
    password,
    plan: 'free',
    credit: parseInt(process.env.FREE_PLAN_MONTHLY_CREDIT) || 100,
    referredBy: referrer?._id || null,
  });

  // Generate kode referral unik untuk user baru
  user.generateReferralCode();

  await user.save();

  // Jika ada referrer, berikan bonus credit ke referrer
  if (referrer) {
    await addCreditAtomic(referrer._id.toString(), 20, 'referral_bonus');
    logger.info('🎁 Referral bonus diberikan', {
      referrerId: referrer._id,
      newUserId: user._id,
    });
  }

  // Buat subscription free plan record
  await Subscription.create({
    userId: user._id,
    plan: 'free',
    status: 'active',
    creditAllotted: parseInt(process.env.FREE_PLAN_MONTHLY_CREDIT) || 100,
    periodStart: new Date(),
    periodEnd: (() => {
      const date = new Date();
      date.setMonth(date.getMonth() + 1);
      return date;
    })(),
  });

  // Generate tokens
  const accessToken = signAccessToken({
    id: user._id.toString(),
    role: user.role,
    plan: user.plan,
  });
  const refreshToken = signRefreshToken(user._id.toString());

  // Simpan refresh token ke database
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  // Set cookies
  setCookies(res, accessToken, refreshToken);

  // Audit log
  await AuditLog.log({
    userId: user._id,
    action: 'USER_REGISTERED',
    resource: 'User',
    resourceId: user._id.toString(),
    metadata: { email, hasReferral: !!referralCode },
    ip: req.ip,
    severity: 'info',
  });

  // Kirim welcome email (async, tidak block response)
  sendWelcomeEmail(user).catch((err) => {
    logger.error('Gagal kirim welcome email', { userId: user._id, error: err.message });
  });

  logger.info('✅ User baru terdaftar', { userId: user._id, email });

  return sendSuccess(res, {
    message: 'Akun berhasil dibuat! Selamat datang di ByLian AI.',
    statusCode: 201,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        plan: user.plan,
        credit: user.credit,
        referralCode: user.referralCode,
      },
    },
  });
}

/**
 * POST /api/v1/auth/login
 * Login user dengan email dan password
 */
async function login(req, res) {
  const { email, password } = req.body;

  // Ambil user dengan password (select: false di schema)
  const user = await User.findOne({ email }).select('+password +refreshToken');

  if (!user) {
    return sendError(res, {
      message: 'Email atau password salah. Silakan coba lagi.',
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  // Cek apakah user login dengan OAuth (tidak punya password)
  if (!user.password && user.oauthProvider !== 'local') {
    return sendError(res, {
      message: `Akun ini terdaftar melalui ${user.oauthProvider}. Silakan login menggunakan ${user.oauthProvider}.`,
      statusCode: 400,
      code: 'OAUTH_ACCOUNT',
    });
  }

  // Verifikasi password
  const isPasswordValid = await user.matchPassword(password);
  if (!isPasswordValid) {
    await AuditLog.log({
      userId: user._id,
      action: 'LOGIN_FAILED',
      ip: req.ip,
      severity: 'warn',
    });

    return sendError(res, {
      message: 'Email atau password salah. Silakan coba lagi.',
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  // Cek ban
  if (user.isBanned) {
    return sendError(res, {
      message: `Akun Anda dinonaktifkan. Alasan: ${user.banReason || 'Pelanggaran kebijakan'}`,
      statusCode: 403,
      code: 'ACCOUNT_BANNED',
    });
  }

  // Generate tokens baru
  const accessToken = signAccessToken({
    id: user._id.toString(),
    role: user.role,
    plan: user.plan,
  });
  const refreshToken = signRefreshToken(user._id.toString());

  // Update refresh token dan last login
  user.refreshToken = refreshToken;
  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip;
  await user.save({ validateBeforeSave: false });

  setCookies(res, accessToken, refreshToken);

  await AuditLog.log({
    userId: user._id,
    action: 'USER_LOGIN',
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    severity: 'info',
  });

  logger.info('✅ User login berhasil', { userId: user._id, email });

  return sendSuccess(res, {
    message: 'Login berhasil. Selamat datang kembali!',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        plan: user.plan,
        credit: user.credit,
        referralCode: user.referralCode,
        preferences: user.preferences,
      },
    },
  });
}

/**
 * POST /api/v1/auth/logout
 */
async function logout(req, res) {
  // Hapus refresh token dari database
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
  }

  clearCookies(res);

  await AuditLog.log({
    userId: req.user?._id,
    action: 'USER_LOGOUT',
    ip: req.ip,
    severity: 'info',
  });

  return sendSuccess(res, { message: 'Anda berhasil keluar. Sampai jumpa lagi!' });
}

/**
 * POST /api/v1/auth/forgot-password
 */
async function forgotPassword(req, res) {
  const { email } = req.body;

  const user = await User.findOne({ email });
  // Selalu kirim response sukses meski email tidak ditemukan (security)
  if (!user) {
    return sendSuccess(res, {
      message: 'Jika email terdaftar, link reset password sudah dikirim. Cek inbox Anda.',
    });
  }

  // Generate reset token yang cryptographically secure
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 jam
  await user.save({ validateBeforeSave: false });

  // Kirim email dengan raw token (bukan hashed)
  sendPasswordResetEmail(user, resetToken).catch((err) => {
    logger.error('Gagal kirim reset password email', { error: err.message });
  });

  return sendSuccess(res, {
    message: 'Jika email terdaftar, link reset password sudah dikirim. Cek inbox Anda.',
  });
}

/**
 * POST /api/v1/auth/reset-password
 */
async function resetPassword(req, res) {
  const { token, password } = req.body;

  // Hash token untuk dibandingkan dengan yang tersimpan
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    return sendError(res, {
      message: 'Link reset password tidak valid atau sudah kadaluarsa. Silakan minta link baru.',
      statusCode: 400,
      code: 'INVALID_RESET_TOKEN',
    });
  }

  // Set password baru (akan di-hash oleh pre-save hook)
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.refreshToken = null; // Invalidate semua sesi
  await user.save();

  clearCookies(res);

  logger.info('✅ Password berhasil direset', { userId: user._id });

  return sendSuccess(res, {
    message: 'Password berhasil direset. Silakan login dengan password baru Anda.',
  });
}

/**
 * GET /api/v1/auth/me
 * Ambil data user yang sedang login
 */
async function getMe(req, res) {
  const user = await User.findById(req.user._id).populate('teamId', 'name plan');

  return sendSuccess(res, {
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        plan: user.plan,
        credit: user.credit,
        creditUsed: user.creditUsed,
        isEmailVerified: user.isEmailVerified,
        referralCode: user.referralCode,
        preferences: user.preferences,
        teamId: user.teamId,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    },
  });
}

module.exports = { register, login, logout, forgotPassword, resetPassword, getMe };
