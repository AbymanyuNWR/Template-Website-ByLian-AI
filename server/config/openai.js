// ============================================================
// ByLian AI – OpenAI Client Configuration
// OpenAI SDK dengan timeout, retry, dan rate limit handling
// ============================================================

const OpenAI = require('openai');
const logger = require('../utils/logger');

// Inisialisasi OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: parseInt(process.env.OPENAI_TIMEOUT_MS) || 60000,
  maxRetries: parseInt(process.env.OPENAI_MAX_RETRIES) || 3,
});

// Registry model yang tersedia berdasarkan plan
const MODEL_REGISTRY = {
  free: process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o-mini',
  pro: process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o-mini',
  enterprise: process.env.OPENAI_ENTERPRISE_MODEL || 'gpt-4o',
};

/**
 * Dapatkan model yang sesuai berdasarkan plan user.
 * @param {string} plan - Plan user: 'free' | 'pro' | 'enterprise'
 * @returns {string} - Model name
 */
function getModelForPlan(plan) {
  return MODEL_REGISTRY[plan] || MODEL_REGISTRY.free;
}

/**
 * Hitung estimasi credit dari jumlah token.
 * 1 credit = TOKENS_PER_CREDIT token (default 1000)
 * @param {number} tokens - Jumlah token
 * @returns {number} - Credit yang digunakan (dibulatkan ke atas)
 */
function tokensToCredits(tokens) {
  const tokensPerCredit = parseInt(process.env.TOKENS_PER_CREDIT) || 1000;
  return Math.ceil(tokens / tokensPerCredit);
}

/**
 * Estimasi token dari teks sebelum dikirim ke OpenAI.
 * Rumus kasar: 1 token ≈ 4 karakter (untuk bahasa Indonesia)
 * @param {string} text - Teks input
 * @returns {number} - Estimasi jumlah token
 */
function estimateTokens(text) {
  if (!text || typeof text !== 'string') return 0;
  return Math.ceil(text.length / 4);
}

module.exports = { openai, getModelForPlan, tokensToCredits, estimateTokens };
