// ============================================================
// ByLian AI – Chat Model
// Untuk penyimpanan percakapan AI Chat
// Mendukung thread, memory context, sharing, dan tagging
// ============================================================

const mongoose = require('mongoose');

// Schema untuk satu pesan dalam conversation
const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 100000, // 100K chars per message
    },
    tokensUsed: {
      type: Number,
      default: 0,
    },
    model: {
      type: String,
      default: 'gpt-4o-mini',
    },
    // Berapa lama AI merespons (milliseconds)
    responseTime: {
      type: Number,
      default: null,
    },
    // Rating user untuk respons ini (opsional)
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
  },
  { _id: false, timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Grup percakapan – semua chat dalam satu thread punya threadId sama
    threadId: {
      type: String,
      required: true,
      index: true,
    },
    // Auto-generated dari 10 karakter pertama pesan pertama
    title: {
      type: String,
      default: 'Percakapan Baru',
      maxlength: 200,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    totalTokens: {
      type: Number,
      default: 0,
    },
    totalMessages: {
      type: Number,
      default: 0,
    },
    // Tool AI yang digunakan: 'chat', 'content', 'code', dll
    tool: {
      type: String,
      default: 'chat',
    },
    // Tag untuk organisasi personal
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: 'Maksimal 10 tag per chat',
      },
    },
    // Sharing feature – buat link publik read-only
    isShared: {
      type: Boolean,
      default: false,
    },
    shareKey: {
      type: String,
      unique: true,
      sparse: true,
      default: null,
    },
    shareExpiresAt: {
      type: Date,
      default: null,
    },
    // Team workspace
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeamWorkspace',
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ────────────────────────────────────────────────
chatSchema.index({ userId: 1, createdAt: -1 });
chatSchema.index({ userId: 1, threadId: 1 });
chatSchema.index({ shareKey: 1 });
chatSchema.index({ teamId: 1 });
// Text search untuk search chat history
chatSchema.index({ title: 'text', 'messages.content': 'text' });

// ── Pre-save: Update totalMessages counter ─────────────────
chatSchema.pre('save', function (next) {
  this.totalMessages = this.messages.length;
  this.totalTokens = this.messages.reduce((sum, msg) => sum + (msg.tokensUsed || 0), 0);
  next();
});

const Chat = mongoose.model('Chat', chatSchema);
module.exports = Chat;
