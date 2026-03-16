// ============================================================
// ByLian AI – JWT Utilities
// Sign accessToken (15min, httpOnly cookie) + refreshToken (7hari)
// Rotation: setiap refresh buat token baru + invalidate lama
// ============================================================

const jwt = require('jsonwebtoken');
const logger = require('./logger');

/**
 * Sign access token (short-lived: 15 menit).
 * Payload: userId, role, plan
 * @param {Object} payload - Data yang di-encode ke token
 * @returns {string} - JWT string
 */
function signAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    issuer: 'bylian-ai',
    audience: 'bylian-ai-users',
  });
}

/**
 * Sign refresh token (long-lived: 7 hari).
 * Hanya berisi userId – lebih sedikit data untuk keamanan.
 * @param {string} userId - User ID dari MongoDB
 * @returns {string} - JWT string
 */
function signRefreshToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    issuer: 'bylian-ai',
    audience: 'bylian-ai-users',
  });
}

/**
 * Verifikasi dan decode access token.
 * Throw JwtExpiredError jika expired, JsonWebTokenError jika invalid.
 * @param {string} token - JWT string untuk diverifikasi
 * @returns {Object} - Decoded payload
 */
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
      issuer: 'bylian-ai',
      audience: 'bylian-ai-users',
    });
  } catch (error) {
    logger.debug('JWT verify failed', { error: error.name, message: error.message });
    throw error;
  }
}

/**
 * Verifikasi dan decode refresh token.
 * @param {string} token - JWT string untuk diverifikasi
 * @returns {Object} - Decoded payload (hanya berisi id)
 */
function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
      issuer: 'bylian-ai',
      audience: 'bylian-ai-users',
    });
  } catch (error) {
    logger.debug('Refresh token verify failed', { error: error.name });
    throw error;
  }
}

/**
 * Set JWT cookies di response.
 * httpOnly: JS tidak bisa baca (XSS protection)
 * secure: hanya HTTPS di production
 * sameSite: 'strict' untuk CSRF protection
 * @param {Response} res - Express response object
 * @param {string} accessToken - Access JWT
 * @param {string} refreshToken - Refresh JWT
 */
function setCookies(res, accessToken, refreshToken) {
  const isProduction = process.env.NODE_ENV === 'production';

  // Access token cookie – 15 menit
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 15 * 60 * 1000, // 15 menit dalam ms
    domain: process.env.COOKIE_DOMAIN || 'localhost',
    path: '/',
  });

  // Refresh token cookie – 7 hari
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 hari dalam ms
    domain: process.env.COOKIE_DOMAIN || 'localhost',
    path: '/api/v1/auth', // hanya bisa dikirim ke endpoint auth
  });
}

/**
 * Clear JWT cookies saat logout.
 * @param {Response} res - Express response object
 */
function clearCookies(res) {
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    domain: process.env.COOKIE_DOMAIN || 'localhost',
  };

  res.clearCookie('accessToken', { ...cookieOptions, path: '/' });
  res.clearCookie('refreshToken', { ...cookieOptions, path: '/api/v1/auth' });
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setCookies,
  clearCookies,
};
