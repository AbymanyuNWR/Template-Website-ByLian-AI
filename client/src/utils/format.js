// ============================================================
// ByLian AI – Format Utility Helpers (Client-side)
// ============================================================

/**
 * Format angka ke Rupiah
 * @param {number} amount
 * @returns {string} - "Rp 149.000"
 */
export function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format tanggal ke Bahasa Indonesia
 * @param {Date|string} date
 * @returns {string} - "10 Maret 2024"
 */
export function formatDateID(date, options = {}) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
    ...options,
  }).format(new Date(date));
}

/**
 * Format tanggal relatif (time ago)
 * @param {Date|string} date
 * @returns {string} - "2 jam lalu"
 */
export function timeAgo(date) {
  const rtf = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });
  const diff = (new Date(date).getTime() - Date.now()) / 1000;
  
  const thresholds = [
    { unit: 'second', max: 60 },
    { unit: 'minute', max: 3600, div: 60 },
    { unit: 'hour', max: 86400, div: 3600 },
    { unit: 'day', max: 2592000, div: 86400 },
    { unit: 'month', max: 31536000, div: 2592000 },
    { unit: 'year', max: Infinity, div: 31536000 },
  ];

  for (const threshold of thresholds) {
    if (Math.abs(diff) < threshold.max) {
      const value = threshold.div ? Math.round(diff / threshold.div) : Math.round(diff);
      return rtf.format(value, threshold.unit);
    }
  }
}

/**
 * Truncate teks panjang
 */
export function truncate(text, maxLength = 100) {
  if (!text || text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
}

/**
 * Format angka besar (1.2K, 3.5M)
 */
export function formatCompact(num) {
  return new Intl.NumberFormat('id-ID', { notation: 'compact' }).format(num);
}

/**
 * Delay helper
 */
export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
