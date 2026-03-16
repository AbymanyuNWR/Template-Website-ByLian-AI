// ============================================================
// ByLian AI – Usage Model
// Tracking semua penggunaan AI per user per tool
// Untuk analytics, billing, dan rate limiting
// ============================================================

const mongoose = require('mongoose');

const usageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Jenis tool AI yang digunakan
    tool: {
      type: String,
      required: true,
      enum: [
        'chat',
        'blog_generator',
        'seo_article',
        'social_media',
        'marketing_copy',
        'email_generator',
        'product_description',
        'headline',
        'ad_copy',
        'newsletter',
        'content_rewrite',
        'code_generator',
        'code_explain',
        'bug_finder',
        'refactor',
        'doc_generator',
        'api_doc',
        'sql_generator',
        'regex_generator',
        'code_converter',
        'unit_test',
        'pdf_summarizer',
        'doc_analyzer',
        'meeting_summary',
        'keyword_extract',
        'sentiment',
        'report_generator',
        'translate',
        'doc_qa',
        'text_classify',
        'image_generator',
        'other',
      ],
    },
    // Token yang digunakan untuk request ini
    promptTokens: {
      type: Number,
      default: 0,
    },
    completionTokens: {
      type: Number,
      default: 0,
    },
    totalTokens: {
      type: Number,
      required: true,
    },
    // Credit yang dikurangi (1 credit = 1000 token)
    creditDeducted: {
      type: Number,
      required: true,
      min: 0,
    },
    // Model yang digunakan
    model: {
      type: String,
      default: 'gpt-4o-mini',
    },
    // Snapshot prompt (dipotong jika terlalu panjang untuk privacy)
    promptSnippet: {
      type: String,
      maxlength: 500,
      default: '',
    },
    // Berapa lama AI merespons (ms)
    responseTime: {
      type: Number,
      default: null,
    },
    // Status response: 'success' | 'error' | 'timeout'
    status: {
      type: String,
      enum: ['success', 'error', 'timeout'],
      default: 'success',
    },
    // Error message jika status error
    errorMessage: {
      type: String,
      default: null,
    },
    // Job ID dari BullMQ (untuk tracing)
    jobId: {
      type: String,
      default: null,
    },
    // Team workspace jika digunakan dalam team context
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeamWorkspace',
      default: null,
    },
    // Tanggal (untuk query per hari yang efisien)
    date: {
      type: String, // format: 'YYYY-MM-DD'
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ────────────────────────────────────────────────
usageSchema.index({ userId: 1, date: 1 });
usageSchema.index({ userId: 1, tool: 1 });
usageSchema.index({ userId: 1, createdAt: -1 });
usageSchema.index({ date: 1 }); // untuk aggregate seluruh sistem

const Usage = mongoose.model('Usage', usageSchema);
module.exports = Usage;
