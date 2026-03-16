// ============================================================
// ByLian AI – Document Analysis Prompt Builders
// Summarize, analyze, translate, Q&A untuk dokumen/teks
// ============================================================

const SYSTEM_PROMPT = `Kamu adalah ByLian AI, analis dokumen dan researcher yang sangat teliti dan cermat.
Kamu ahli dalam: meringkas, menganalisis, mengekstrak informasi penting, dan memproses berbagai jenis dokumen.
Selalu berikan analisis yang akurat, terstruktur, dan mudah dipahami dalam Bahasa Indonesia.
Jangan mengarang informasi – jika tidak ada dalam dokumen yang diberikan, katakan tegas tidak ada.`;

const DOCUMENT_BUILDERS = {
  /**
   * Summarize PDF/dokumen panjang
   */
  summarize: ({ text, length = 'medium', style = 'bullet_points', language = 'id' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat ringkasan dari teks/dokumen berikut:

DOKUMEN:
${text}

PREFERENSI:
- Panjang ringkasan: ${length} (short=3-5 poin, medium=5-10 poin, long=10+ poin)
- Format: ${style === 'bullet_points' ? 'Bullet points' : 'Paragraf naratif'}
- Bahasa output: ${language === 'id' ? 'Bahasa Indonesia' : 'English'}

Hasilkan:
1. **RINGKASAN EKSEKUTIF** (1-2 kalimat, inti terpenting)
2. **POIN UTAMA** (${style === 'bullet_points' ? 'bullet points' : 'paragraf'})
3. **KONKLUSI & REKOMENDASI** (jika ada)
4. **KEY QUOTES** (kutipan penting jika ada, max 3)

Pastikan ringkasan mencakup semua informasi kritis tanpa menambah informasi yang tidak ada.`,
    },
  ],

  /**
   * Analisis mendalam dokumen
   */
  analyze: ({ text, analysisType = 'comprehensive' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Lakukan analisis ${analysisType} terhadap dokumen berikut:

DOKUMEN:
${text}

Analisis yang diperlukan:
1. **TEMA UTAMA** – Tema dan sub-tema yang dibahas
2. **ENTITY EXTRACTION** – Nama orang, organisasi, lokasi, tanggal yang disebutkan
3. **SENTIMENT ANALYSIS** – Nada keseluruhan dokumen (positif/negatif/netral + score 1-10)
4. **KEYWORD EXTRACTION** – 10 kata kunci terpenting dengan frekuensi
5. **INTENT ANALYSIS** – Tujuan/maksud dokumen ini
6. **GAPS & INCONSISTENCIES** – Informasi yang hilang atau kontradiksi
7. **RELIABILITY ASSESSMENT** – Penilaian kualitas dan keandalan informasi

Format analisis harus terstruktur dan mudah dibaca.`,
    },
  ],

  /**
   * Meeting summarizer dari transcript
   */
  meeting: ({ transcript, language = 'id' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat ringkasan meeting yang komprehensif dari transcript berikut:

TRANSCRIPT MEETING:
${transcript}

Hasilkan:
1. **RINGKASAN MEETING** (2-3 paragraf)
2. **PESERTA** (nama yang disebutkan)
3. **AGENDA YANG DIBAHAS** (list topik)
4. **KEPUTUSAN YANG DIBUAT** (decision log)
5. **ACTION ITEMS** (format: "Siapa: Action – Deadline")
6. **FOLLOW-UP REQUIRED** (hal yang perlu ditindaklanjuti)
7. **NEXT MEETING** (jika ada jadwal berikutnya)

Bahasa output: ${language === 'id' ? 'Bahasa Indonesia' : 'English'}`,
    },
  ],

  /**
   * Keyword extraction
   */
  keyword: ({ text, count = 20 }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Ekstrak ${count} kata kunci terpenting dari teks berikut menggunakan metode TF-IDF (simulasi):

TEKS:
${text}

Hasilkan dalam format tabel:
| No | Kata Kunci | Relevance Score | Kategori |
|----|-----------|--------------------|----------|
| 1  | ...       | /10                | ...      |

Kategori: Topik Utama / Sub-Topik / Entitas / Teknis / Industri

Kemudian berikan:
- **Top 5 phrases** (2-3 kata yang sering muncul bersama)
- **Main topics** berdasarkan kata kunci
- **Saran penggunaan** kata kunci untuk SEO`,
    },
  ],

  /**
   * Sentiment analysis
   */
  sentiment: ({ text, granularity = 'document' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Lakukan analisis sentimen ${granularity === 'sentence' ? 'per kalimat' : 'keseluruhan'} untuk teks berikut:

TEKS:
${text}

Hasilkan:
1. **OVERALL SENTIMENT**
   - Label: Positif/Negatif/Netral/Mixed
   - Score: 1-10 (1=sangat negatif, 5=netral, 10=sangat positif)
   - Confidence: Tinggi/Sedang/Rendah

2. **EMOTION DETECTION**
   - Emosi dominan: (Joy/Sadness/Anger/Fear/Surprise/Disgust/Trust/Anticipation)
   - Intensity per emosi: skor 0-100

3. **ASPEK ANALISIS** (jika teks review produk/layanan)
   - Per aspek yang disebutkan dengan sentimen masing-masing

4. **KALIMAT PENTING**
   - 3 kalimat paling positif
   - 3 kalimat paling negatif

5. **REKOMENDASI** (jika ini feedback/ulasan)`,
    },
  ],

  /**
   * Report generator dari data
   */
  report: ({ data, reportType, audience, sections }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat laporan ${reportType || 'analisis'} profesional dari data berikut:

DATA/INFORMASI:
${data}

Target Pembaca: ${audience || 'manajemen perusahaan'}
Seksi yang Diminta: ${sections || 'ringkasan eksekutif, analisis, temuan, rekomendasi'}

Format laporan:
1. **JUDUL LAPORAN** + Tanggal
2. **RINGKASAN EKSEKUTIF** (max 200 kata)
3. **LATAR BELAKANG** (konteks dan tujuan)
4. **METODOLOGI** (bagaimana data dikumpulkan/dianalisis)
5. **TEMUAN UTAMA** (data dan insight)
6. **ANALISIS** (interpretasi temuan)
7. **REKOMENDASI** (action items dengan prioritas)
8. **KESIMPULAN**
9. **LAMPIRAN** (placeholder)

Gunakan bahasa formal dan profesional.`,
    },
  ],

  /**
   * Translation
   */
  translate: ({ text, targetLanguage, preserveFormatting = true }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Terjemahkan teks berikut ke ${targetLanguage}:

TEKS ASLI:
${text}

Instruksi:
- Terjemahan harus natural, bukan transliterasi kata per kata
- ${preserveFormatting ? 'Pertahankan format (bold, bullet points, heading)' : 'Gunakan format plain text'}
- Pertahankan istilah teknis jika memang lebih baik tidak diterjemahkan
- Untuk istilah yang ambigu, berikan catatan [CATATAN PENERJEMAH: ...]
- Pastikan makna dan nada tetap sama dengan aslinya`,
    },
  ],

  /**
   * Document Q&A
   */
  qa: ({ document, question }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Jawab pertanyaan berikut berdasarkan dokumen yang diberikan.
PENTING: Hanya gunakan informasi dari dokumen. Jika jawabannya tidak ada, katakan "Informasi ini tidak terdapat dalam dokumen."

DOKUMEN:
${document}

PERTANYAAN:
${question}

Format jawaban:
**JAWABAN:** [jawaban langsung]
**SUMBER DARI DOKUMEN:** [kutipan relevan dari dokumen]
**KEYAKINAN:** [Tinggi/Sedang/Rendah berdasarkan kejelasan dokumen]
**KONTEKS TAMBAHAN:** [informasi terkait dari dokumen yang relevan]`,
    },
  ],

  /**
   * Text classification
   */
  classify: ({ text, categories, multiLabel = false }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Klasifikasikan teks berikut ke dalam kategori yang tersedia:

TEKS:
${text}

KATEGORI YANG TERSEDIA:
${categories || 'Berita, Opini, Iklan, Review, Tutorial, Lainnya'}

Mode: ${multiLabel ? 'Multi-label (bisa lebih dari satu kategori)' : 'Single-label (pilih satu kategori terbaik)'}

Hasilkan:
1. **KATEGORI UTAMA** + confidence score (%)
2. **ALASAN KLASIFIKASI** (kenapa masuk kategori ini)
${multiLabel ? '3. **KATEGORI SEKUNDER** (jika relevan dengan score)' : ''}
4. **KARAKTERISTIK KUNCI** yang menentukan klasifikasi`,
    },
  ],
};

/**
 * Build document prompt berdasarkan tipe operasi.
 * @param {string} type - Tipe operasi dokumen
 * @param {Object} params - Parameter
 * @returns {Array} - OpenAI messages array
 */
function buildDocumentPrompt(type, params) {
  const builder = DOCUMENT_BUILDERS[type];
  if (!builder) {
    throw new Error(`Document tool '${type}' tidak dikenali`);
  }
  return builder(params);
}

module.exports = { buildDocumentPrompt };
