// ============================================================
// ByLian AI – Role Guard Middleware
// Pastikan user punya role yang dibutuhkan sebelum akses endpoint
// Selalu digunakan setelah authenticate middleware
// ============================================================

const { sendError } = require('../utils/response');

/**
 * Middleware factory: batasi akses berdasarkan role.
 * Usage: router.get('/admin-only', authenticate, requireRole('admin'), handler)
 * @param {...string} roles - Role yang diizinkan (contoh: 'admin', 'user')
 * @returns {Function} - Express middleware
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, {
        message: 'Akses ditolak. Silakan login terlebih dahulu.',
        statusCode: 401,
        code: 'UNAUTHORIZED',
      });
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        message: 'Anda tidak memiliki akses untuk halaman ini.',
        statusCode: 403,
        code: 'FORBIDDEN',
      });
    }

    return next();
  };
}

/**
 * Middleware: Pastikan user punya plan tertentu.
 * Usage: requirePlan('pro', 'enterprise')
 * @param {...string} plans - Plan yang diizinkan
 */
function requirePlan(...plans) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, { message: 'Login terlebih dahulu.', statusCode: 401 });
    }

    if (!plans.includes(req.user.plan)) {
      return sendError(res, {
        message: `Fitur ini hanya tersedia untuk plan ${plans.join(' atau ')}. Upgrade sekarang untuk akses penuh.`,
        statusCode: 403,
        code: 'PLAN_REQUIRED',
        data: { requiredPlans: plans, currentPlan: req.user.plan },
      });
    }

    return next();
  };
}

/**
 * Middleware: Pastikan user adalah pemilik resource.
 * @param {Function} getResourceOwnerId - Function yang mengambil owner ID dari request
 */
function requireOwnership(getResourceOwnerId) {
  return async (req, res, next) => {
    try {
      const ownerId = await getResourceOwnerId(req);
      
      // Admin bisa akses semua resource
      if (req.user.role === 'admin') return next();
      
      if (ownerId?.toString() !== req.user._id?.toString()) {
        return sendError(res, {
          message: 'Anda tidak memiliki akses ke resource ini.',
          statusCode: 403,
          code: 'FORBIDDEN',
        });
      }

      return next();
    } catch {
      return sendError(res, { message: 'Resource tidak ditemukan.', statusCode: 404 });
    }
  };
}

module.exports = { requireRole, requirePlan, requireOwnership };
