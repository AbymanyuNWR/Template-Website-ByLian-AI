// ============================================================
// ByLian AI – Code Tool Prompt Builders
// Generate, explain, debug, refactor, document kode
// Support multi-language: JS, Python, Java, PHP, Go, dll
// ============================================================

const SYSTEM_PROMPT = `Kamu adalah ByLian AI, senior software engineer dan code mentor terbaik.
Kamu ahli dalam semua bahasa pemrograman modern: JavaScript/TypeScript, Python, Java, PHP, Go, Rust, C++, SQL, dll.
Berikan kode yang clean, well-commented, mengikuti best practices, dan production-ready.
Selalu jelaskan keputusan teknis yang kamu buat dalam Bahasa Indonesia yang mudah dipahami.`;

const CODE_BUILDERS = {
  /**
   * Generate kode dari deskripsi natural language
   */
  generate: ({ description, language = 'JavaScript', framework, requirements }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Generate kode ${language}${framework ? ` menggunakan ${framework}` : ''} untuk:

DESKRIPSI:
${description}

REQUIREMENTS TAMBAHAN:
${requirements || '-'}

Format output:
\`\`\`${language.toLowerCase()}
// KODE LENGKAP DI SINI
// Setiap bagian penting harus ada comment penjelasan
\`\`\`

**Penjelasan Implementasi:**
[Jelaskan logika dan keputusan teknis dalam Bahasa Indonesia]

**Cara Penggunaan:**
[Contoh penggunaan kode]

**Edge Cases yang Ditangani:**
[List edge case yang sudah dihandle]`,
    },
  ],

  /**
   * Penjelasan kode line by line
   */
  explain: ({ code, language, level = 'intermediate' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Jelaskan kode berikut untuk level ${level} (beginner/intermediate/advanced):

\`\`\`${language || 'javascript'}
${code}
\`\`\`

Berikan penjelasan:
1. **Tujuan Kode**: Apa yang dilakukan kode ini secara keseluruhan
2. **Breakdown Baris per Baris**: Jelaskan setiap bagian penting
3. **Konsep yang Digunakan**: Design pattern, algoritma, dll
4. **Flow Eksekusi**: Bagaimana urutan jalannya kode
5. **Potensi Masalah**: Kelemahan atau hal yang perlu diperhatikan

Gunakan Bahasa Indonesia yang mudah dipahami.`,
    },
  ],

  /**
   * Bug finder dan debugger
   */
  bug_find: ({ code, language, errorMessage, expectedBehavior }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Analisis dan temukan bug dalam kode berikut:

\`\`\`${language || 'javascript'}
${code}
\`\`\`

${errorMessage ? `**Error yang terjadi:**\n${errorMessage}\n` : ''}
${expectedBehavior ? `**Perilaku yang diharapkan:**\n${expectedBehavior}\n` : ''}

Hasilkan:
1. **Bug yang Ditemukan** (list semua bug dengan baris yang bermasalah)
2. **Root Cause Analysis** untuk setiap bug
3. **Kode yang Sudah Diperbaiki** (full code dengan fix)
4. **Penjelasan Perbaikan** dalam Bahasa Indonesia
5. **Prevention Tips** agar bug serupa tidak terjadi lagi`,
    },
  ],

  /**
   * Code refactor
   */
  refactor: ({ code, language, goals }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Refactor kode berikut untuk kualitas yang lebih baik:

\`\`\`${language || 'javascript'}
${code}
\`\`\`

Goals refactoring: ${goals || 'cleaner code, better performance, lebih maintainable'}

Hasilkan:
1. **Analisis Kode Saat Ini** (masalah yang ditemukan)
2. **Kode Setelah Refactor** (complete file)
3. **Changelog** (apa saja yang diubah dan mengapa)
4. **Performance Impact** (jika ada)

Ikuti prinsip: DRY, SOLID, Clean Code, KISS.`,
    },
  ],

  /**
   * Documentation generator (JSDoc/docstring style)
   */
  doc_generate: ({ code, language, style = 'jsdoc' }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Generate dokumentasi ${style} untuk kode berikut:

\`\`\`${language || 'javascript'}
${code}
\`\`\`

Hasilkan:
1. **Kode dengan dokumentasi lengkap** (JSDoc/docstring untuk setiap function, class, method)
2. **README Section** (bagaimana cara menggunakan module/file ini)
3. **Example Usage** (contoh kode penggunaan)

Dokumentasi harus: deskriptif, akurat, mencakup @param, @returns, @throws, @example.`,
    },
  ],

  /**
   * API documentation (Swagger/OpenAPI style)
   */
  api_doc: ({ endpoints, authType, baseUrl }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Buat dokumentasi API dalam format Swagger/OpenAPI YAML untuk endpoint berikut:

Base URL: ${baseUrl || 'https://api.example.com/v1'}
Autentikasi: ${authType || 'Bearer Token (JWT)'}

Endpoint yang perlu didokumentasikan:
${endpoints}

Untuk setiap endpoint hasilkan:
- Path, method (GET/POST/PUT/DELETE)
- Summary dan description
- Request parameters (path, query, body)
- Request body schema (jika ada)
- Response schema (sukses dan error)
- Authentication requirement
- Contoh request/response

Format: YAML yang valid untuk Swagger 3.0`,
    },
  ],

  /**
   * SQL query generator dari natural language
   */
  sql: ({ description, dbType = 'PostgreSQL', schema }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Convert deskripsi ini menjadi SQL query ${dbType}:

DESKRIPSI: ${description}
${schema ? `\nSKEMA DATABASE:\n${schema}` : ''}

Hasilkan:
1. **SQL Query** yang optimal
2. **Penjelasan Query** baris per baris
3. **Index yang Disarankan** (jika ada)
4. **Query Alternative** (jika ada cara lain yang lebih baik)
5. **Performance Note** (estimasi efficiency)

Safety check: tandai jika query bisa berbahaya (DELETE tanpa WHERE, dll).`,
    },
  ],

  /**
   * Regex generator
   */
  regex: ({ description, language = 'JavaScript', testCases }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Generate ekspresi reguler (regex) untuk ${language}:

KEBUTUHAN: ${description}
${testCases ? `\nTEST CASES:\nHarus cocok: ${testCases.match?.join(', ')}\nTidak boleh cocok: ${testCases.noMatch?.join(', ')}` : ''}

Hasilkan:
1. **Regex Pattern** (dengan flags yang tepat)
2. **Penjelasan Pattern** (setiap bagian regex dijelaskan)
3. **Kode Penggunaan** di ${language}
4. **Test Cases** (contoh yang match dan tidak match)
5. **Edge Cases** yang perlu diperhatikan`,
    },
  ],

  /**
   * Konversi kode antar bahasa
   */
  convert: ({ code, fromLanguage, toLanguage }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Convert kode dari ${fromLanguage} ke ${toLanguage}:

\`\`\`${fromLanguage.toLowerCase()}
${code}
\`\`\`

Hasilkan:
1. **Kode ${toLanguage}** yang idiomatic (bukan transliterasi literal)
2. **Penjelasan Perbedaan** antara kedua bahasa untuk kode ini
3. **Perubahan yang Diperlukan** (penyesuaian library, syntax, dll)
4. **Potential Issues** (apa yang mungkin berbeda behavior-nya)

Pastikan kode ${toLanguage} mengikuti best practices dan gaya bahasa tersebut.`,
    },
  ],

  /**
   * Unit test generator
   */
  unit_test: ({ code, language = 'JavaScript', framework = 'Jest', coverage }) => [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Generate unit tests ${framework} untuk kode berikut:

\`\`\`${language.toLowerCase()}
${code}
\`\`\`

Target coverage: ${coverage || '100%'}

Buat test yang mencakup:
1. **Happy path** (skenario normal/sukses)
2. **Edge cases** (input kosong, null, undefined, extreme values)
3. **Error cases** (expected exceptions dan error handling)
4. **Boundary conditions** (batas nilai)

Format test dengan:
- describe() block yang jelas
- test/it name yang descriptive
- Arrange-Act-Assert pattern
- Mock semua external dependencies

Hasilkan test file yang siap langsung dijalankan.`,
    },
  ],
};

/**
 * Build code prompt berdasarkan tipe operasi.
 * @param {string} type - Tipe operasi code
 * @param {Object} params - Parameter
 * @returns {Array} - OpenAI messages array
 */
function buildCodePrompt(type, params) {
  const builder = CODE_BUILDERS[type];
  if (!builder) {
    throw new Error(`Code tool '${type}' tidak dikenali`);
  }
  return builder(params);
}

module.exports = { buildCodePrompt };
