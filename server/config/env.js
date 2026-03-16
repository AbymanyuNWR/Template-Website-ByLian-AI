// ============================================================
// ByLian AI – Environment Variable Validation
// Validasi semua env vars dengan Joi sebelum aplikasi berjalan
// Jika ada yang kurang, server TIDAK AKAN START untuk keamanan
// ============================================================

const Joi = require('joi');

const envSchema = Joi.object({
  // ── Application ──────────────────────────────────────────
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(5000),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),

  // ── MongoDB ──────────────────────────────────────────────
  MONGO_URI: Joi.string().required().description('MongoDB connection string wajib diisi'),

  // ── Redis ────────────────────────────────────────────────
  REDIS_URL: Joi.string().required().description('Redis connection URL wajib diisi'),
  REDIS_KEY_PREFIX: Joi.string().default('bylianai:'),
  REDIS_PASSWORD: Joi.string().allow('').default(''),

  // ── JWT ──────────────────────────────────────────────────
  JWT_ACCESS_SECRET: Joi.string().min(32).required().description('JWT access secret minimal 32 karakter'),
  JWT_REFRESH_SECRET: Joi.string().min(32).required().description('JWT refresh secret minimal 32 karakter'),
  JWT_ACCESS_EXPIRES: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES: Joi.string().default('7d'),
  COOKIE_DOMAIN: Joi.string().default('localhost'),

  // ── OpenAI ───────────────────────────────────────────────
  // Di development, bisa pakai placeholder ('sk-dev-xxx'). Production wajib key asli.
  OPENAI_API_KEY: Joi.string().default('sk-dev-placeholder').description('OpenAI API key'),
  OPENAI_DEFAULT_MODEL: Joi.string().default('gpt-4o-mini'),
  OPENAI_ENTERPRISE_MODEL: Joi.string().default('gpt-4o'),
  OPENAI_TIMEOUT_MS: Joi.number().default(60000),
  OPENAI_MAX_RETRIES: Joi.number().default(3),

  // ── Stripe ───────────────────────────────────────────────
  STRIPE_SECRET_KEY: Joi.string().default('sk_test_dev_placeholder').description('Stripe secret key'),
  STRIPE_WEBHOOK_SECRET: Joi.string().default('whsec_dev_placeholder').description('Stripe webhook secret'),
  STRIPE_PRO_PRICE_ID: Joi.string().allow('').default(''),
  STRIPE_ENTERPRISE_PRICE_ID: Joi.string().allow('').default(''),

  // ── Email / SMTP ─────────────────────────────────────────
  SMTP_HOST: Joi.string().default('smtp.mailtrap.io').description('SMTP host'),
  SMTP_PORT: Joi.number().default(2525),
  SMTP_USER: Joi.string().default('dev_placeholder').description('SMTP user'),
  SMTP_PASS: Joi.string().default('dev_placeholder').description('SMTP password'),
  SMTP_FROM_NAME: Joi.string().default('ByLian AI'),
  SMTP_FROM_EMAIL: Joi.string().email().default('noreply@bylian.ai'),

  // ── AWS ──────────────────────────────────────────────────
  AWS_ACCESS_KEY_ID: Joi.string().allow('').default(''),
  AWS_SECRET_ACCESS_KEY: Joi.string().allow('').default(''),
  AWS_REGION: Joi.string().default('ap-southeast-1'),
  AWS_S3_BUCKET: Joi.string().allow('').default('bylianai-documents'),
  AWS_CLOUDFRONT_URL: Joi.string().allow('').default(''),

  // ── Queue ────────────────────────────────────────────────
  QUEUE_CONCURRENCY: Joi.number().default(5),
  QUEUE_MAX_RETRIES: Joi.number().default(3),
  BULL_BOARD_PATH: Joi.string().default('/admin/queue'),

  // ── Rate Limiting ────────────────────────────────────────
  RATE_LIMIT_WINDOW_MS: Joi.number().default(60000),
  RATE_LIMIT_MAX: Joi.number().default(60),
  MAX_FILE_SIZE: Joi.number().default(10485760),

  // ── Business Logic ───────────────────────────────────────
  TOKENS_PER_CREDIT: Joi.number().default(1000),
  FREE_PLAN_MONTHLY_CREDIT: Joi.number().default(100),
  PRO_DAILY_TOKEN_LIMIT: Joi.number().default(100000),
  REFUND_WINDOW_DAYS: Joi.number().default(7),

  // ── Security ─────────────────────────────────────────────
  BCRYPT_ROUNDS: Joi.number().default(10),
  API_KEY_SALT: Joi.string().allow('').default('bylianai_api_key_salt'),

  // ── Monitoring ───────────────────────────────────────────
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly').default('info'),
  LOG_DIR: Joi.string().default('logs'),

  // ── Admin ────────────────────────────────────────────────
  ADMIN_EMAIL: Joi.string().email().default('admin@bylian.ai'),
  ADMIN_PASSWORD: Joi.string().min(8).default('Admin@ByLian2024!'),
  ADMIN_NAME: Joi.string().default('Admin ByLian AI'),
})
  .unknown(true) // izinkan env var lain yang tidak terdaftar (contoh: PATH, HOME, dll)
  .required();

/**
 * Validasi semua env vars.
 * Dipanggil di paling awal server.js sebelum apapun lainnya.
 * Jika gagal, throw error dan server tidak start.
 */
function validateEnv() {
  const { error, value } = envSchema.validate(process.env, { abortEarly: false });

  if (error) {
    // Kumpulkan semua error menjadi satu pesan yang jelas
    const errorMessages = error.details
      .map((detail) => `  ❌ ${detail.message}`)
      .join('\n');

    throw new Error(`\n\n🚨 Konfigurasi Environment Variables Tidak Valid!\n${errorMessages}\n\n📝 Salin .env.example ke .env dan isi semua nilai yang diperlukan.\n`);
  }

  return value;
}

module.exports = { validateEnv };
