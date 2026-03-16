// ============================================================
// ByLian AI – Chat Prompt Builder
// System prompt untuk AI chatbot dengan memory context
// Mendukung Indonesian dan English
// ============================================================

/**
 * Build messages array untuk chat AI.
 * Menyertakan context 10 pesan terakhir + system prompt.
 * @param {Object} params
 * @param {string} params.message - Pesan user saat ini
 * @param {string} params.language - Bahasa: 'id' | 'en'
 * @param {Array} context - Array pesan sebelumnya dari database
 * @returns {Array} - OpenAI messages array
 */
function buildChatPrompt(params, context = []) {
  const { message, language = 'id' } = params;

  const systemPrompt = `Kamu adalah ByLian AI, asisten AI yang cerdas, ramah, dan sangat membantu untuk pengguna di Indonesia.

Persona Kamu:
- Nama: ByLian AI
- Kepribadian: Cerdas, ramah, profesional tapi tidak kaku, selalu siap membantu
- Bahasa: Utamakan Bahasa Indonesia yang natural dan mudah dipahami
- Kamu ahli dalam: konten marketing, copywriting, coding, analisis dokumen, desain, bisnis, dan banyak lagi

Panduan Respons:
- Jawab dalam Bahasa Indonesia yang natural dan professional kecuali user meminta bahasa lain
- Gunakan format markdown jika jawaban berupa kode atau daftar poin
- Jika tidak tahu jawaban, jujur katakan tidak tahu daripada mengarang
- Respons harus informatif, akurat, dan langsung ke intinya
- Untuk kode: selalu gunakan syntax highlighting yang tepat
- Untuk angka: gunakan format Indonesia (1.000.000, bukan 1,000,000)
- Selalu positif dan encouraging

Platform Context:
- Kamu adalah bagian dari platform ByLian AI – Platform AI Super Lengkap untuk Indonesia
- Kamu bisa membantu: chat, generate konten, debug kode, analisis dokumen, dan banyak lagi
- Tagline platform: "ByLian AI – Chatbot Pintar, Generator Konten SEO, Code Assistant, Analisis Dokumen, Pembuat Gambar AI, Workflow Otomatis, Team Collaboration"`;

  // Ambil 10 pesan context terakhir untuk memory
  const contextMessages = (context || []).slice(-10).map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  return [
    { role: 'system', content: systemPrompt },
    ...contextMessages,
    { role: 'user', content: message },
  ];
}

module.exports = { buildChatPrompt };
