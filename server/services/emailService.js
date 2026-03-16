// ============================================================
// ByLian AI – Email Service
// Template email MJML yang cantik dalam Bahasa Indonesia
// Semua email dikirim async – gagal tidak interrupt main flow
// ============================================================

const { sendEmail, baseTemplate } = require('../config/mailer');
const { formatIDR, formatDateID } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Email: Selamat datang setelah registrasi
 */
async function sendWelcomeEmail(user) {
  const html = baseTemplate({
    title: 'Selamat Datang di ByLian AI!',
    previewText: 'Akun Anda berhasil dibuat. Mulai eksplorasi fitur AI kami.',
    content: `
      <mj-text font-size="22px" font-weight="700" color="#1F2937">
        Halo, ${user.name}! 👋
      </mj-text>
      <mj-text>
        Selamat datang di <strong>ByLian AI</strong> – Platform AI Super Lengkap untuk Indonesia!
        Akun Anda telah berhasil dibuat dan siap digunakan.
      </mj-text>
      <mj-text>
        Dengan akun Free Anda, Anda mendapatkan:
      </mj-text>
      <mj-text>
        • <strong>100 credit gratis</strong> setiap bulan<br/>
        • Akses ke semua AI tools (Chat, Content, Code, Document, Image)<br/>
        • Riwayat percakapan 30 hari<br/>
        • Prompt Library komunitas
      </mj-text>
      <mj-text>
        Mulai eksplorasi ByLian AI sekarang dan rasakan kekuatan AI untuk produktivitas Anda! 🚀
      </mj-text>
    `,
    buttonText: 'Mulai Sekarang →',
    buttonUrl: `${process.env.FRONTEND_URL}/dashboard`,
  });

  await sendEmail({
    to: user.email,
    subject: '🎉 Selamat Datang di ByLian AI!',
    html,
  });
}

/**
 * Email: Invoice setelah upgrade plan
 */
async function sendInvoiceEmail(user, subscription, pdfBuffer) {
  const html = baseTemplate({
    title: 'Invoice Pembayaran ByLian AI',
    previewText: `Invoice untuk plan ${subscription.plan} Anda sudah siap.`,
    content: `
      <mj-text font-size="22px" font-weight="700" color="#1F2937">
        Invoice Pembayaran ✓
      </mj-text>
      <mj-text>
        Halo, <strong>${user.name}</strong>!<br/>
        Terima kasih atas pembayaran Anda. Berikut detail transaksi:
      </mj-text>
      <mj-section padding="0">
        <mj-column>
          <mj-table>
            <tr style="background-color: #F9FAFB;">
              <td style="padding: 12px; font-weight: 600;">Plan</td>
              <td style="padding: 12px;">${subscription.plan.toUpperCase()}</td>
            </tr>
            <tr>
              <td style="padding: 12px; font-weight: 600;">Jumlah</td>
              <td style="padding: 12px;">${formatIDR(subscription.amountPaid)}</td>
            </tr>
            <tr style="background-color: #F9FAFB;">
              <td style="padding: 12px; font-weight: 600;">Periode</td>
              <td style="padding: 12px;">${formatDateID(subscription.periodStart)} – ${formatDateID(subscription.periodEnd)}</td>
            </tr>
            <tr>
              <td style="padding: 12px; font-weight: 600;">No. Invoice</td>
              <td style="padding: 12px;">${subscription.invoiceNumber || '-'}</td>
            </tr>
          </mj-table>
        </mj-column>
      </mj-section>
      <mj-text>
        Invoice PDF terlampir dalam email ini untuk keperluan administrasi Anda.
      </mj-text>
    `,
    buttonText: 'Lihat Dashboard',
    buttonUrl: `${process.env.FRONTEND_URL}/billing`,
  });

  const attachments = pdfBuffer
    ? [
        {
          filename: `invoice-bylianai-${subscription.invoiceNumber || Date.now()}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ]
    : [];

  await sendEmail({
    to: user.email,
    subject: `🧾 Invoice ByLian AI – ${subscription.plan.toUpperCase()} Plan`,
    html,
    attachments,
  });
}

/**
 * Email: Refund disetujui
 */
async function sendRefundApprovedEmail(user, refundRequest) {
  const html = baseTemplate({
    title: 'Refund Anda Telah Disetujui',
    previewText: `Refund sebesar ${formatIDR(refundRequest.amount)} sedang diproses.`,
    content: `
      <mj-text font-size="22px" font-weight="700" color="#059669">
        Refund Disetujui ✓
      </mj-text>
      <mj-text>
        Halo, <strong>${user.name}</strong>!<br/>
        Kabar baik! Permintaan refund Anda telah kami setujui.
      </mj-text>
      <mj-text>
        <strong>Detail Refund:</strong><br/>
        • Jumlah: ${formatIDR(refundRequest.amount)}<br/>
        • Tanggal Disetujui: ${formatDateID(new Date())}<br/>
        • Estimasi Masuk: 5-10 hari kerja (tergantung bank)
      </mj-text>
      <mj-text>
        Dana akan dikembalikan ke metode pembayaran asal Anda. Jika ada pertanyaan, hubungi tim support kami.
      </mj-text>
    `,
    buttonText: 'Cek Status Refund',
    buttonUrl: `${process.env.FRONTEND_URL}/billing?tab=refund`,
  });

  await sendEmail({
    to: user.email,
    subject: '✅ Permintaan Refund Anda Telah Disetujui – ByLian AI',
    html,
  });
}

/**
 * Email: Refund ditolak
 */
async function sendRefundRejectedEmail(user, refundRequest, reason) {
  const html = baseTemplate({
    title: 'Permintaan Refund Ditolak',
    previewText: 'Sayangnya permintaan refund Anda tidak dapat diproses.',
    content: `
      <mj-text font-size="22px" font-weight="700" color="#DC2626">
        Permintaan Refund Tidak Dapat Diproses
      </mj-text>
      <mj-text>
        Halo, <strong>${user.name}</strong>,<br/>
        Setelah meninjau permintaan refund Anda, kami mohon maaf tidak dapat menyetujuinya.
      </mj-text>
      <mj-text>
        <strong>Alasan:</strong><br/>
        ${reason}
      </mj-text>
      <mj-text>
        Jika Anda memiliki pertanyaan atau keberatan, silakan hubungi tim support kami langsung.
        Kami siap membantu Anda 24/7.
      </mj-text>
    `,
    buttonText: 'Hubungi Support',
    buttonUrl: `${process.env.FRONTEND_URL}/support`,
  });

  await sendEmail({
    to: user.email,
    subject: '❌ Pembaruan Status Refund – ByLian AI',
    html,
  });
}

/**
 * Email: Reset password
 */
async function sendPasswordResetEmail(user, resetToken) {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

  const html = baseTemplate({
    title: 'Reset Password ByLian AI',
    previewText: 'Link reset password Anda sudah siap. Berlaku 1 jam.',
    content: `
      <mj-text font-size="22px" font-weight="700" color="#1F2937">
        Reset Password
      </mj-text>
      <mj-text>
        Halo, <strong>${user.name}</strong>!<br/>
        Kami menerima permintaan untuk reset password akun Anda.
        Klik tombol di bawah untuk membuat password baru:
      </mj-text>
      <mj-text color="#6B7280" font-size="13px">
        ⚠️ Link ini hanya berlaku selama <strong>1 jam</strong>.
        Jika Anda tidak meminta reset password, abaikan email ini – akun Anda aman.
      </mj-text>
    `,
    buttonText: 'Reset Password Sekarang',
    buttonUrl: resetUrl,
  });

  await sendEmail({
    to: user.email,
    subject: '🔐 Reset Password Akun ByLian AI Anda',
    html,
  });

  logger.info('📧 Password reset email terkirim', { userId: user._id });
}

/**
 * Email: Undangan masuk team workspace
 */
async function sendTeamInviteEmail(email, workspace, inviter, inviteToken) {
  const acceptUrl = `${process.env.FRONTEND_URL}/team/accept-invite?token=${inviteToken}`;

  const html = baseTemplate({
    title: 'Undangan Bergabung ke Tim',
    previewText: `${inviter.name} mengundang Anda bergabung ke workspace "${workspace.name}".`,
    content: `
      <mj-text font-size="22px" font-weight="700" color="#1F2937">
        Undangan Bergabung ke Tim 🤝
      </mj-text>
      <mj-text>
        <strong>${inviter.name}</strong> mengundang Anda untuk bergabung ke workspace
        <strong>"${workspace.name}"</strong> di ByLian AI.
      </mj-text>
      <mj-text>
        Dengan bergabung, Anda akan mendapatkan akses ke:
        ✓ Shared AI prompts dan results<br/>
        ✓ Team credit pool<br/>
        ✓ Kolaborasi real-time
      </mj-text>
      <mj-text color="#6B7280" font-size="13px">
        Undangan ini berlaku selama 48 jam.
      </mj-text>
    `,
    buttonText: 'Terima Undangan →',
    buttonUrl: acceptUrl,
  });

  await sendEmail({
    to: email,
    subject: `🤝 ${inviter.name} Mengundang Anda ke ${workspace.name} – ByLian AI`,
    html,
  });
}

module.exports = {
  sendWelcomeEmail,
  sendInvoiceEmail,
  sendRefundApprovedEmail,
  sendRefundRejectedEmail,
  sendPasswordResetEmail,
  sendTeamInviteEmail,
};
