// ============================================================
// ByLian AI – Response Helpers
// Standarisasi format response API untuk konsistensi
// Semua response mengikuti format yang sama
// ============================================================

/**
 * Format tanggal ke Bahasa Indonesia.
 * @param {Date|string} date
 * @returns {string} - Contoh: "10 Maret 2024 19:30"
 */
function formatDateID(date) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(date));
}

/**
 * Format angka ke format mata uang IDR.
 * @param {number} amount - Jumlah dalam IDR
 * @returns {string} - Contoh: "Rp 149.000"
 */
function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Kirim response sukses yang terstandarisasi.
 * @param {Response} res - Express response object
 * @param {Object} options
 * @param {*} options.data - Data yang akan dikembalikan
 * @param {string} options.message - Pesan sukses dalam Bahasa Indonesia
 * @param {number} options.statusCode - HTTP status code (default: 200)
 * @param {Object} options.meta - Metadata tambahan (contoh: pagination)
 */
function sendSuccess(res, { data = null, message = 'Berhasil', statusCode = 200, meta = null } = {}) {
  const response = {
    success: true,
    message,
    data,
  };

  if (meta) response.meta = meta;

  return res.status(statusCode).json(response);
}

/**
 * Kirim response error yang terstandarisasi.
 * @param {Response} res - Express response object
 * @param {Object} options
 * @param {string} options.message - Pesan error dalam Bahasa Indonesia
 * @param {number} options.statusCode - HTTP status code (default: 500)
 * @param {*} options.errors - Detail error (validation errors, dll)
 * @param {string} options.code - Error code untuk frontend (contoh: 'CREDIT_INSUFFICIENT')
 */
function sendError(res, { message = 'Terjadi kesalahan', statusCode = 500, errors = null, code = null } = {}) {
  const response = {
    success: false,
    message,
  };

  if (errors) response.errors = errors;
  if (code) response.code = code;

  return res.status(statusCode).json(response);
}

/**
 * Buat metadata pagination standar.
 * @param {Object} options
 * @param {number} options.total - Total item
 * @param {number} options.page - Halaman saat ini
 * @param {number} options.limit - Item per halaman
 * @returns {Object} - Pagination metadata
 */
function paginationMeta({ total, page, limit }) {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

/**
 * Parse pagination dari query string.
 * @param {Object} query - Express req.query
 * @returns {Object} - { page, limit, skip }
 */
function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

module.exports = {
  sendSuccess,
  sendError,
  paginationMeta,
  parsePagination,
  formatDateID,
  formatIDR,
};
