// ============================================================
// ByLian AI – Nodemailer + MJML Mailer Configuration
// Email templates dalam Bahasa Indonesia yang cantik
// ============================================================

const nodemailer = require('nodemailer');
const mjml = require('mjml');
const logger = require('../utils/logger');

// Buat transporter Nodemailer
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: parseInt(process.env.SMTP_PORT) === 465, // true untuk port 465 (SSL)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  // Pool konek untuk mengirim banyak email efisien
  pool: true,
  maxConnections: 5,
  maxMessages: 100,
  // Timeout
  connectionTimeout: 10000,
  socketTimeout: 30000,
});

// Verifikasi koneksi SMTP saat startup (hanya di production)
if (process.env.NODE_ENV === 'production') {
  transporter.verify((error) => {
    if (error) {
      logger.error('❌ SMTP connection gagal', { error: error.message });
    } else {
      logger.info('✅ SMTP server siap untuk mengirim email');
    }
  });
}

/**
 * Helper: Konversi MJML ke HTML.
 * MJML memastikan email tampil baik di semua email client.
 * @param {string} mjmlTemplate - Template MJML string
 * @returns {string} - HTML yang sudah dikompilasi
 */
function compileTemplate(mjmlTemplate) {
  const { html, errors } = mjml(mjmlTemplate, {
    validationLevel: 'soft', // 'strict' untuk development
    minify: process.env.NODE_ENV === 'production',
  });

  if (errors && errors.length > 0) {
    logger.warn('⚠️ MJML template ada warning', { errors });
  }

  return html;
}

/**
 * Kirim email dengan template.
 * @param {object} options
 * @param {string} options.to - Email penerima
 * @param {string} options.subject - Subjek email
 * @param {string} options.html - HTML body
 * @param {Array} [options.attachments] - Attachment opsional
 */
async function sendEmail({ to, subject, html, attachments = [] }) {
  try {
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'ByLian AI'}" <${process.env.SMTP_FROM_EMAIL || 'noreply@bylian.ai'}>`,
      to,
      subject,
      html,
      attachments,
    });

    logger.info('📧 Email terkirim', {
      messageId: info.messageId,
      to,
      subject,
    });

    return info;
  } catch (error) {
    logger.error('❌ Gagal mengirim email', {
      to,
      subject,
      error: error.message,
    });
    // Jangan throw error – email gagal tidak boleh halt main business logic
    // Cukup log saja
  }
}

// ── Email Template Builders ────────────────────────────────

/**
 * Template dasar semua email ByLian AI.
 * Menggunakan MJML untuk kompatibilitas semua email client.
 */
function baseTemplate({ title, previewText, content, buttonText, buttonUrl }) {
  return compileTemplate(`
    <mjml>
      <mj-head>
        <mj-title>${title}</mj-title>
        <mj-preview>${previewText}</mj-preview>
        <mj-attributes>
          <mj-all font-family="'Inter', Arial, sans-serif" />
          <mj-text font-size="15px" line-height="1.6" color="#374151" />
        </mj-attributes>
        <mj-style>
          .cta-button { text-decoration: none !important; }
        </mj-style>
      </mj-head>
      <mj-body background-color="#F3F4F6">
        <!-- Header -->
        <mj-section background-color="#6366F1" padding="24px 40px">
          <mj-column>
            <mj-text font-size="22px" font-weight="700" color="#FFFFFF" align="center">
              ✨ ByLian AI
            </mj-text>
            <mj-text font-size="12px" color="#C7D2FE" align="center">
              Platform AI Super Lengkap untuk Indonesia
            </mj-text>
          </mj-column>
        </mj-section>

        <!-- Content -->
        <mj-section background-color="#FFFFFF" padding="40px" border-radius="0 0 12px 12px">
          <mj-column>
            ${content}
            ${buttonText && buttonUrl ? `
            <mj-button
              background-color="#6366F1"
              color="#FFFFFF"
              font-size="15px"
              font-weight="600"
              border-radius="8px"
              padding="14px 28px"
              href="${buttonUrl}"
              css-class="cta-button"
            >
              ${buttonText}
            </mj-button>
            ` : ''}
          </mj-column>
        </mj-section>

        <!-- Footer -->
        <mj-section padding="24px 40px">
          <mj-column>
            <mj-text align="center" font-size="12px" color="#9CA3AF">
              © 2024 ByLian AI. Semua hak dilindungi.<br/>
              Jl. Teknologi Digital No. 1, Jakarta, Indonesia<br/>
              <a href="{{{unsubscribeUrl}}}" style="color: #9CA3AF;">Berhenti Berlangganan</a>
            </mj-text>
          </mj-column>
        </mj-section>
      </mj-body>
    </mjml>
  `);
}

module.exports = { sendEmail, baseTemplate, compileTemplate };
