// ============================================================
// ByLian AI – Prompt Model
// Library prompt yang bisa dibuat user dan dibagikan
// Mendukung template dengan dynamic variable {{variable}}
// ============================================================

const mongoose = require('mongoose');

const promptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Judul prompt harus diisi'],
      trim: true,
      maxlength: [200, 'Judul maksimal 200 karakter'],
    },
    description: {
      type: String,
      maxlength: [1000, 'Deskripsi maksimal 1000 karakter'],
      default: '',
    },
    content: {
      type: String,
      required: [true, 'Isi prompt harus diisi'],
      maxlength: [10000, 'Konten prompt maksimal 10000 karakter'],
    },
    // Kategori prompt
    category: {
      type: String,
      required: true,
      enum: [
        'chat',
        'content',
        'copywriting',
        'code',
        'document',
        'image',
        'marketing',
        'seo',
        'social_media',
        'email',
        'business',
        'education',
        'creative',
        'other',
      ],
    },
    // Variable dinamis dalam prompt, contoh: ['nama_produk', 'target_audience']
    variables: {
      type: [String],
      default: [],
    },
    // Tag untuk pencarian
    tags: {
      type: [String],
      default: [],
    },
    // Visibilitas prompt
    isPublic: {
      type: Boolean,
      default: false,
    },
    // Template bawaan sistem yang tidak bisa diedit user
    isTemplate: {
      type: Boolean,
      default: false,
    },
    // Berapa kali prompt ini digunakan
    usageCount: {
      type: Number,
      default: 0,
    },
    // Rating rata-rata dari user yang menggunakan
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    // Tool yang paling cocok untuk prompt ini
    recommendedTool: {
      type: String,
      default: 'chat',
    },
    // Bahasa prompt
    language: {
      type: String,
      default: 'id', // Bahasa Indonesia
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeamWorkspace',
      default: null,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ────────────────────────────────────────────────
promptSchema.index({ userId: 1, createdAt: -1 });
promptSchema.index({ category: 1, isPublic: 1 });
promptSchema.index({ isPublic: 1, usageCount: -1 });
promptSchema.index({ isTemplate: 1 });
promptSchema.index({ title: 'text', description: 'text', tags: 'text' });

const Prompt = mongoose.model('Prompt', promptSchema);
module.exports = Prompt;
