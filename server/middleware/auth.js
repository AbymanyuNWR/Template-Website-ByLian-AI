// ============================================================
// ByLian AI – Auth Middleware
// Verifikasi JWT dari httpOnly cookie atau Authorization header
// Juga handle token refresh otomatis jika access token expired
// ============================================================

const { verifyAccessToken, verifyRefreshToken, signAccessToken, signRefreshToken, setCookies } = require('../utils/jwt');
const User = require('../models/User');
const { sendError } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Middleware: Pastikan request sudah terautentikasi.
 * Cek: 1) httpOnly cookie, 2) Authorization Bearer header
 * Jika access token expired, coba refresh otomatis.
 * Attach req.user dengan data user dari database.
 */
async function authenticate(req, res, next) {
  let accessToken = null;
  let refreshToken = null;

  // Prioritas 1: httpOnly cookie
  if (req.cookies?.accessToken) {
    accessToken = req.cookies.accessToken;
    refreshToken = req.cookies?.refreshToken;
  }
  // Prioritas 2: Authorization Bearer header (untuk API key flow)
  else if (req.headers.authorization?.startsWith('Bearer ')) {
    accessToken = req.headers.authorization.split(' ')[1];
  }

  if (!accessToken) {
    return sendError(res, {
      message: 'Akses ditolak. Silakan login terlebih dahulu.',
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }

  try {
    // Verifikasi access token
    const decoded = verifyAccessToken(accessToken);

    // Ambil user dari DB (cek juga isBanned)
    const user = await User.findById(decoded.id).select('-password -refreshToken');

    if (!user) {
      return sendError(res, {
        message: 'Akun tidak ditemukan. Silakan login kembali.',
        statusCode: 401,
        code: 'USER_NOT_FOUND',
      });
    }

    if (user.isBanned) {
      return sendError(res, {
        message: `Akun Anda telah dinonaktifkan. Alasan: ${user.banReason || 'Pelanggaran kebijakan'}. Hubungi support untuk bantuan.`,
        statusCode: 403,
        code: 'ACCOUNT_BANNED',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    // Access token expired – coba auto-refresh
    if (error.name === 'TokenExpiredError' && refreshToken) {
      return await handleTokenRefresh(req, res, next, refreshToken);
    }

    logger.debug('JWT authentication failed', { error: error.name });

    return sendError(res, {
      message: 'Sesi Anda telah berakhir. Silakan login kembali.',
      statusCode: 401,
      code: 'TOKEN_INVALID',
    });
  }
}

/**
 * Handle auto-refresh access token menggunakan refresh token.
 * Rotation: buat access + refresh token baru, simpan ke cookie.
 * @param {Request} req
 * @param {Response} res
 * @param {Function} next
 * @param {string} refreshToken
 */
async function handleTokenRefresh(req, res, next, refreshToken) {
  try {
    const decoded = verifyRefreshToken(refreshToken);
    
    // Ambil user dan verifikasi refresh token match yang tersimpan
    const user = await User.findById(decoded.id).select('+refreshToken');
    
    if (!user || user.refreshToken !== refreshToken) {
      // Token tidak match – bisa jadi token dicuri dan sudah di-rotate
      return sendError(res, {
        message: 'Sesi tidak valid. Silakan login kembali untuk keamanan akun Anda.',
        statusCode: 401,
        code: 'REFRESH_TOKEN_INVALID',
      });
    }

    if (user.isBanned) {
      return sendError(res, {
        message: 'Akun Anda telah dinonaktifkan.',
        statusCode: 403,
        code: 'ACCOUNT_BANNED',
      });
    }

    // Buat token baru (rotation)
    const newAccessToken = signAccessToken({
      id: user._id.toString(),
      role: user.role,
      plan: user.plan,
    });
    const newRefreshToken = signRefreshToken(user._id.toString());

    // Simpan refresh token baru ke database
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    // Set cookie baru
    setCookies(res, newAccessToken, newRefreshToken);

    // Attach user ke request (tanpa sensitive fields)
    req.user = await User.findById(user._id).select('-password -refreshToken');
    
    logger.debug('🔄 Access token auto-refreshed', { userId: user._id });
    
    return next();
  } catch (refreshError) {
    logger.debug('Refresh token invalid atau expired', { error: refreshError.name });
    
    return sendError(res, {
      message: 'Sesi Anda telah berakhir. Silakan login kembali.',
      statusCode: 401,
      code: 'SESSION_EXPIRED',
    });
  }
}

/**
 * Middleware opsional: attach user kalau ada token, tapi tidak block kalau tidak ada.
 * Berguna untuk public endpoint yang butuh info user jika login.
 */
async function optionalAuthenticate(req, res, next) {
  const accessToken = req.cookies?.accessToken || 
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

  if (!accessToken) {
    req.user = null;
    return next();
  }

  try {
    const decoded = verifyAccessToken(accessToken);
    req.user = await User.findById(decoded.id).select('-password -refreshToken');
  } catch {
    req.user = null;
  }

  return next();
}

module.exports = { authenticate, optionalAuthenticate };
