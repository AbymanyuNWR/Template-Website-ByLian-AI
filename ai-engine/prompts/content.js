// ============================================================
// ByLian AI – Content Generation Prompt Builders
// Template prompt untuk semua content generator tool
// Blog, SEO Article, Social Media, Marketing, Email, dll
// ============================================================

const SYSTEM_PROMPT = `Kamu adalah ByLian AI, AI copywriter dan content strategist terbaik Indonesia.
Tugas kamu: membuat konten berkualitas tinggi yang engaging, persuasif, dan relevan untuk audiens Indonesia.
Selalu gunakan Bahasa Indonesia yang natural, tidak kaku, dan mudah dipahami.
Format output dengan markdown yang rapi jika sesuai.`;

const CONTENT_BUILDERS = {
  /**
   * Blog artikel lengkap
   */
  blog: ({ title, keywords, wordCount = 1000, tone = 'informatif', targetAudience = 'umum' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buatkan artikel blog yang komprehensif dengan kriteria berikut:

Judul: ${title}
Kata Kunci Utama: ${keywords}
Target Pembaca: ${targetAudience}
Tone/Nada: ${tone}
Panjang Target: sekitar ${wordCount} kata

Struktur yang diinginkan:
1. Judul yang menarik (H1)
2. Meta description (1 paragraf, 150 karakter)
3. Pendahuluan yang engaging (hook + permasalahan + solusi)
4. Minimal 4-5 subjudul (H2) dengan konten padat
5. Bullet points atau numbered list jika relevan
6. Contoh atau data nyata (jika memungkinkan)
7. CTA (Call to Action) di akhir
8. Kesimpulan yang kuat

Pastikan artikel ini SEO-friendly dengan penggunaan kata kunci yang natural.`,
    },
  ],

  /**
   * Artikel SEO dengan keyword research simulation
   */
  seo_article: ({ keyword, relatedKeywords, wordCount = 1500, location = 'Indonesia' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat artikel SEO yang dioptimalkan untuk keyword berikut:

Keyword Utama: ${keyword}
Related Keywords: ${relatedKeywords || '-'}
Target Lokasi: ${location}
Panjang: ${wordCount} kata

Persyaratan SEO:
- Keyword density 1-2% (natural, tidak keyword stuffing)
- Gunakan keyword di: judul H1, H2 pertama, paragraf pertama, meta description
- Alt text placeholder untuk gambar: [ALT: deskripsi gambar]
- Internal link placeholder: [LINK INTERNAL: topik terkait]
- Schema markup suggestion di akhir artikel

Format:
---
META TITLE: (60 karakter)
META DESCRIPTION: (150 karakter)
---
[Artikel lengkap]
---
SUGGESTED SCHEMA: (Article/FAQ/HowTo)
---`,
    },
  ],

  /**
   * Caption media sosial
   */
  social_media: ({ topic, platform, tone = 'casual', hashtags = true, emojiLevel = 'medium' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat 5 variasi caption ${platform || 'Instagram/Twitter/LinkedIn'} untuk:

Topik: ${topic}
Nada: ${tone}
Emoji: ${emojiLevel} (low/medium/high)
Hashtag: ${hashtags ? 'Ya, 5-10 hashtag relevan' : 'Tidak perlu'}

Untuk setiap variasi:
- Variasi 1: Informatif/edukatif
- Variasi 2: Storytelling/personal
- Variasi 3: Pertanyaan/engagement
- Variasi 4: Humor/entertaining  
- Variasi 5: CTA/promotional

Platform tips:
- Instagram: max 2200 karakter, hashtagnya di akhir
- Twitter: max 280 karakter, singkat dan impactful
- LinkedIn: lebih formal, storytelling, no excessive hashtag`,
    },
  ],

  /**
   * Marketing copy (AIDA framework)
   */
  marketing_copy: ({ productName, features, benefits, targetAudience, goal = 'penjualan' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat marketing copy yang persuasif menggunakan framework AIDA:

Produk/Layanan: ${productName}
Fitur Utama: ${features}
Manfaat: ${benefits}
Target Audiens: ${targetAudience}
Goal: ${goal}

Hasilkan:
1. HEADLINE (3 variasi – emotionally compelling)
2. SUBHEADLINE (klarifikasi value proposition)
3. BODY COPY menggunakan AIDA:
   - Attention: Hook pembuka yang kuat
   - Interest: Bangun minat dengan pain point
   - Desire: Tunjukkan transformasi/manfaat
   - Action: CTA yang urgent dan clear
4. SOCIAL PROOF placeholder
5. GUARANTEE statement

Format untuk landing page.`,
    },
  ],

  /**
   * Email marketing
   */
  email: ({ subject, productName, offer, cta, senderName = 'Tim ByLian AI' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat email marketing yang profesional dan convert:

Subjek Email: ${subject}
Produk/Layanan: ${productName}
Penawaran: ${offer}
CTA: ${cta}
Pengirim: ${senderName}

Format:
---
SUBJECT LINE: ${subject}
PREVIEW TEXT: (40-90 karakter)
---

[Salam pembuka yang personal]
[Pembuka yang langsung ke pain point – 1 paragraf]
[Body utama – value proposition dan offer – 2-3 paragraf]
[Bullet points manfaat]
[CTA button text + URL placeholder]
[Closing + signature]
[P.S. – reinforcement atau urgency]

Tone: ramah tapi profesional, tidak terlalu sales-y, genuine.`,
    },
  ],

  /**
   * Deskripsi produk e-commerce
   */
  product_description: ({ productName, category, features, price, targetCustomer }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat deskripsi produk yang menarik untuk e-commerce:

Nama Produk: ${productName}
Kategori: ${category}
Fitur: ${features}
Harga: ${price || '-'}
Target Pembeli: ${targetCustomer}

Hasilkan:
1. SHORT DESCRIPTION (1-2 kalimat untuk product listing)
2. LONG DESCRIPTION HTML-ready (untuk halaman detail):
   - Opening hook
   - Deskripsi lengkap fitur
   - Manfaat utama (benefit-focused, bukan feature-focused)
   - Spesifikasi teknis (jika ada)
   - USP (Unique Selling Proposition)
3. 5 BULLET POINTS untuk Amazon/Tokopedia style`,
    },
  ],

  /**
   * Generator headline
   */
  headline: ({ topic, tone, audience }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Generate 15 variasi headline yang powerful untuk:

Topik: ${topic}
Nada: ${tone || 'persuasif'}
Target Audiens: ${audience || 'umum'}

Buat dalam kategori:
- 3 headline berbasis ANGKA (contoh: "7 Cara...")
- 3 headline berbasis PERTANYAAN (contoh: "Apakah Anda...")
- 3 headline berbasis HOW TO (contoh: "Cara Mudah...")
- 3 headline berbasis EMOTIONAL (fear, hope, curiosity)
- 3 headline berbasis TREND/NEWS

Untuk setiap headline, tambahkan:
- Skor clickbait potential (1-10)
- SEO potential (1-10)

Urutkan dari yang paling recommended.`,
    },
  ],

  /**
   * Ad copy untuk berbagai platform
   */
  ad_copy: ({ productName, landingPageGoal, platform, budget, audience }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat ad copy yang convert untuk platform ${platform || 'Facebook/Instagram'}:

Produk: ${productName}
Goal: ${landingPageGoal}
Platform: ${platform}
Target Audiens: ${audience}

Hasilkan:
1. PRIMARY TEXT (untuk Facebook/Instagram Ads)
2. HEADLINE (30 karakter - untuk Google Ads headline)
3. DESCRIPTION (90 karakter - untuk Google Ads)
4. CTA recommendations
5. A/B Testing suggestion (2 variasi berbeda angle)

Platform-specific tips yang harus diikuti.`,
    },
  ],

  /**
   * Newsletter builder
   */
  newsletter: ({ topic, sections, editionNumber, brandName }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat template newsletter yang menarik:

Topik Utama: ${topic}
Seksi yang Diinginkan: ${sections || 'intro, konten utama, tips, CTA'}
Edisi: ${editionNumber ? `#${editionNumber}` : 'Edisi Mingguan'}
Brand: ${brandName || 'ByLian AI'}

Struktur newsletter:
1. SUBJECT LINE (3 opsi)
2. HEADER dengan tanggal dan edisi
3. INTRO (personal note dari editor)
4. KONTEN UTAMA (artikel atau update terbaru)
5. TIPS CEPAT (3-5 tips actionable)
6. FEATURE PRODUK/LAYANAN (soft sell)
7. CTA UTAMA
8. FOOTER dengan unsubscribe info

Tone: hangat, seperti dari teman yang berpengetahuan.`,
    },
  ],

  /**
   * Rewrite/rephrase konten
   */
  rewrite: ({ originalText, tone, targetAudience, purpose }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Tulis ulang teks berikut dengan tone yang berbeda:

TEKS ASLI:
${originalText}

INSTRUKSI REWRITE:
- Tone/Nada Baru: ${tone || 'lebih formal dan profesional'}
- Target Audiens: ${targetAudience || 'profesional bisnis'}
- Tujuan: ${purpose || 'meningkatkan keterbacaan dan engagement'}

Syarat:
- Pertahankan makna dan informasi utama
- Ganti kata-kata dengan sinonim yang lebih tepat
- Perbaiki struktur kalimat jika perlu
- Hapus redundansi
- Tambahkan transisi yang lebih baik

Hasilkan 2 versi rewrite yang berbeda pendekatan.`,
    },
  ],
};

/**
 * Build content prompt berdasarkan jenis content.
 * @param {string} type - Jenis content
 * @param {Object} params - Parameter untuk content tersebut
 * @returns {Array} - OpenAI messages array
 */
function buildContentPrompt(type, params) {
  const builder = CONTENT_BUILDERS[type];
  if (!builder) {
    throw new Error(`Content type '${type}' tidak dikenali`);
  }
  return builder(params);
}

module.exports = { buildContentPrompt };
