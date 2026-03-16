// ============================================================
// ByLian AI – Request Validation Middleware
// Joi schema validation factory untuk semua endpoint
// Validasi body, query, dan params dengan Indonesian error messages
// ============================================================

const Joi = require('joi');
const { sendError } = require('../utils/response');

/**
 * Middleware factory untuk validasi request dengan Joi schema.
 * @param {Joi.Schema} schema - Joi schema untuk validasi
 * @param {'body'|'query'|'params'} target - Bagian request yang divalidasi
 * @returns {Function} - Express middleware
 */
function validate(schema, target = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,   // tampilkan semua error sekaligus
      allowUnknown: false, // tolak field yang tidak didefinisikan
      stripUnknown: true,  // hapus field yang tidak dikenal dari value
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: translateJoiError(detail),
      }));

      return sendError(res, {
        message: 'Data yang dikirim tidak valid',
        statusCode: 422,
        errors,
        code: 'VALIDATION_ERROR',
      });
    }

    // Ganti req[target] dengan value yang sudah di-strip
    req[target] = value;
    return next();
  };
}

/**
 * Translate Joi error message ke Bahasa Indonesia.
 * @param {Joi.ValidationErrorItem} detail
 * @returns {string}
 */
function translateJoiError(detail) {
  const field = detail.path.join('.');
  const { type } = detail;

  const translations = {
    'any.required': `${field} harus diisi`,
    'string.empty': `${field} tidak boleh kosong`,
    'string.min': `${field} minimal ${detail.context?.limit} karakter`,
    'string.max': `${field} maksimal ${detail.context?.limit} karakter`,
    'string.email': `Format email tidak valid`,
    'string.uri': `Format URL tidak valid`,
    'string.pattern.base': `Format ${field} tidak valid`,
    'number.min': `${field} minimal ${detail.context?.limit}`,
    'number.max': `${field} maksimal ${detail.context?.limit}`,
    'number.integer': `${field} harus berupa bilangan bulat`,
    'boolean.base': `${field} harus berupa true atau false`,
    'array.min': `${field} minimal ${detail.context?.limit} item`,
    'array.max': `${field} maksimal ${detail.context?.limit} item`,
    'any.only': `${field} harus salah satu dari: ${detail.context?.valids?.join(', ')}`,
  };

  return translations[type] || detail.message;
}

// ── Reusable Joi Schemas ───────────────────────────────────

const schemas = {
  // ── Auth ────────────────────────────────────────────────
  register: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(72).required(),
    referralCode: Joi.string().alphanum().length(8).optional().allow(''),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required(),
  }),

  resetPassword: Joi.object({
    token: Joi.string().required(),
    password: Joi.string().min(8).max(72).required(),
  }),

  // ── AI ─────────────────────────────────────────────────
  chatMessage: Joi.object({
    message: Joi.string().min(1).max(10000).required(),
    threadId: Joi.string().optional(),
    model: Joi.string().valid('gpt-4o-mini', 'gpt-4o').optional(),
  }),

  contentGenerate: Joi.object({
    tool: Joi.string().required(),
    params: Joi.object().required(),
    model: Joi.string().optional(),
  }),

  // ── Refund ─────────────────────────────────────────────
  createRefund: Joi.object({
    subscriptionId: Joi.string().required(),
    reason: Joi.string().min(20).max(2000).required(),
    proofUrl: Joi.string().uri().optional().allow(''),
  }),

  approveRefund: Joi.object({
    adminNote: Joi.string().max(1000).optional().allow(''),
    isPartial: Joi.boolean().optional(),
    partialAmount: Joi.number().positive().optional(),
  }),

  rejectRefund: Joi.object({
    adminNote: Joi.string().min(10).max(1000).required(),
  }),

  // ── Team ───────────────────────────────────────────────
  createTeam: Joi.object({
    name: Joi.string().min(3).max(100).required(),
    description: Joi.string().max(500).optional().allow(''),
  }),

  inviteMember: Joi.object({
    email: Joi.string().email().required(),
    role: Joi.string().valid('admin', 'member', 'viewer').required(),
  }),

  // ── Profile ────────────────────────────────────────────
  updateProfile: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    bio: Joi.string().max(500).optional().allow(''),
    preferences: Joi.object({
      theme: Joi.string().valid('light', 'dark', 'system').optional(),
      emailNotifications: Joi.boolean().optional(),
    }).optional(),
  }),
};

module.exports = { validate, schemas };
