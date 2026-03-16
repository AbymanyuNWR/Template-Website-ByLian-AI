// ============================================================
// ByLian AI – Credit Service
// Operasi kredit dengan Mongoose atomic transaction
// Semua operasi deduct/add/rollback pakai session Mongo
// Concurrent-safe: tidak bisa ada race condition
// ============================================================

const mongoose = require('mongoose');
const User = require('../models/User');
const Usage = require('../models/Usage');
const AuditLog = require('../models/AuditLog');
const { redis } = require('../config/redis');
const logger = require('../utils/logger');
const { tokensToCredits } = require('../config/openai');

// Cache key prefix untuk credit user di Redis
const CREDIT_CACHE_KEY = (userId) => `credit:${userId}`;
const CREDIT_CACHE_TTL = 300; // 5 menit cache

/**
 * Ambil credit user dari Redis cache atau MongoDB.
 * Cache supaya tidak query DB setiap kali cek credit.
 * @param {string} userId
 * @returns {Promise<number>} - Jumlah credit saat ini
 */
async function getUserCredit(userId) {
  const cacheKey = CREDIT_CACHE_KEY(userId);
  
  // Cek cache Redis dulu
  const cached = await redis.get(cacheKey);
  if (cached !== null) {
    return parseInt(cached, 10);
  }

  // Miss cache – ambil dari MongoDB
  const user = await User.findById(userId).select('credit plan');
  if (!user) throw new Error('User tidak ditemukan');

  // Simpan ke cache
  await redis.setex(cacheKey, CREDIT_CACHE_TTL, user.credit.toString());
  
  return user.credit;
}

/**
 * Invalidate credit cache setelah operasi deduct/add.
 * @param {string} userId
 */
async function invalidateCreditCache(userId) {
  await redis.del(CREDIT_CACHE_KEY(userId));
}

/**
 * Cek apakah user punya cukup credit sebelum AI call.
 * Estimasi dari jumlah token yang diperlukan.
 * @param {string} userId
 * @param {number} estimatedTokens - Estimasi token yang dibutuhkan
 * @returns {Promise<{sufficient: boolean, credit: number, required: number}>}
 */
async function checkCreditSufficiency(userId, estimatedTokens) {
  const user = await User.findById(userId).select('credit plan');
  if (!user) throw new Error('User tidak ditemukan');

  // Enterprise dan Pro plan: cek daily token limit, bukan credit
  if (user.plan === 'enterprise') {
    return { sufficient: true, credit: -1, required: 0 };
  }

  if (user.plan === 'pro') {
    // Cek daily token limit
    const dailyUsed = await getDailyTokenUsage(userId);
    const limit = parseInt(process.env.PRO_DAILY_TOKEN_LIMIT) || 100000;
    const sufficient = dailyUsed + estimatedTokens <= limit;
    return { sufficient, dailyUsed, dailyLimit: limit, required: estimatedTokens };
  }

  // Free plan: cek credit
  const requiredCredit = tokensToCredits(estimatedTokens);
  const sufficient = user.credit >= requiredCredit;
  
  return {
    sufficient,
    credit: user.credit,
    required: requiredCredit,
    plan: user.plan,
  };
}

/**
 * Deduct credit secara atomic menggunakan Mongoose session.
 * CRITICAL: Gunakan findOneAndUpdate dengan $inc untuk atomic update.
 * Ini mencegah race condition jika dua request bersamaan.
 * @param {string} userId
 * @param {number} creditAmount - Jumlah credit untuk dikurangi
 * @param {Object} usageData - Data untuk disimpan di Usage collection
 * @returns {Promise<{success: boolean, remainingCredit: number}>}
 */
async function deductCreditAtomic(userId, creditAmount, usageData) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Atomic update: hanya kurangi jika credit >= creditAmount
    // $inc negatif + conditional check dalam satu operasi
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        credit: { $gte: creditAmount }, // hanya update jika credit cukup
      },
      {
        $inc: { credit: -creditAmount, creditUsed: creditAmount },
      },
      {
        new: true,
        session,
        select: 'credit creditUsed plan',
      }
    );

    // Jika updatedUser null = credit tidak cukup
    if (!updatedUser) {
      await session.abortTransaction();
      throw new Error('CREDIT_INSUFFICIENT');
    }

    // Simpan ke Usage collection dalam session yang sama
    const today = new Date().toISOString().split('T')[0]; // 'YYYY-MM-DD'
    await Usage.create(
      [
        {
          userId,
          tool: usageData.tool || 'other',
          promptTokens: usageData.promptTokens || 0,
          completionTokens: usageData.completionTokens || 0,
          totalTokens: usageData.totalTokens || creditAmount * 1000,
          creditDeducted: creditAmount,
          model: usageData.model || 'gpt-4o-mini',
          promptSnippet: (usageData.prompt || '').substring(0, 500),
          responseTime: usageData.responseTime || null,
          status: 'success',
          jobId: usageData.jobId || null,
          teamId: usageData.teamId || null,
          date: today,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    // Invalidate Redis cache setelah berhasil
    await invalidateCreditCache(userId);

    logger.info('💳 Credit berhasil dikurangi', {
      userId,
      creditDeducted: creditAmount,
      remainingCredit: updatedUser.credit,
      tool: usageData.tool,
    });

    return {
      success: true,
      remainingCredit: updatedUser.credit,
      creditDeducted: creditAmount,
    };
  } catch (error) {
    await session.abortTransaction();
    
    if (error.message !== 'CREDIT_INSUFFICIENT') {
      logger.error('❌ Gagal deduct credit (transaction rolled back)', {
        userId,
        creditAmount,
        error: error.message,
      });
    }
    
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Tambah credit secara atomic (untuk purchase atau bonus referral).
 * @param {string} userId
 * @param {number} creditAmount - Jumlah credit yang ditambahkan
 * @param {string} reason - Alasan penambahan ('purchase', 'refund', 'bonus', 'monthly_reset')
 * @returns {Promise<{newCredit: number}>}
 */
async function addCreditAtomic(userId, creditAmount, reason = 'purchase') {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $inc: { credit: creditAmount } },
      { new: true, session, select: 'credit' }
    );

    if (!updatedUser) {
      await session.abortTransaction();
      throw new Error('User tidak ditemukan');
    }

    // Audit log
    await AuditLog.create(
      [
        {
          userId,
          action: 'CREDIT_ADDED',
          resource: 'User',
          resourceId: userId,
          metadata: { creditAmount, reason, newTotal: updatedUser.credit },
          severity: 'info',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    await invalidateCreditCache(userId);

    logger.info('💰 Credit berhasil ditambahkan', {
      userId,
      creditAmount,
      reason,
      newTotal: updatedUser.credit,
    });

    return { newCredit: updatedUser.credit, creditAdded: creditAmount };
  } catch (error) {
    await session.abortTransaction();
    logger.error('❌ Gagal tambah credit', { userId, creditAmount, error: error.message });
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Rollback credit untuk refund.
 * CRITICAL: Juga reset creditUsed agar user tidak bisa refund lagi.
 * Dipanggil saat admin approve refund.
 * @param {string} userId
 * @param {number} creditAmount - Jumlah credit yang di-rollback
 * @param {string} refundRequestId - ID RefundRequest untuk audit trail
 * @returns {Promise<{success: boolean}>}
 */
async function rollbackCreditForRefund(userId, creditAmount, refundRequestId) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Rollback: kurangi credit yang pernah ditambahkan, reset creditUsed juga
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $inc: { credit: -creditAmount },
        $set: { creditUsed: 0, plan: 'free' }, // downgrade ke free setelah refund
      },
      { new: true, session, select: 'credit plan' }
    );

    if (!updatedUser) {
      await session.abortTransaction();
      throw new Error('User tidak ditemukan untuk rollback');
    }

    // Audit log rollback
    await AuditLog.create(
      [
        {
          userId,
          action: 'CREDIT_ROLLBACK_REFUND',
          resource: 'RefundRequest',
          resourceId: refundRequestId,
          metadata: { creditRolledBack: creditAmount, newCredit: updatedUser.credit },
          severity: 'warn',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    await invalidateCreditCache(userId);

    logger.warn('🔄 Credit di-rollback karena refund', {
      userId,
      creditAmount,
      refundRequestId,
      newCredit: updatedUser.credit,
    });

    return { success: true, newCredit: updatedUser.credit };
  } catch (error) {
    await session.abortTransaction();
    logger.error('❌ Gagal rollback credit untuk refund', {
      userId,
      creditAmount,
      refundRequestId,
      error: error.message,
    });
    throw error;
  } finally {
    session.endSession();
  }
}

/**
 * Hitung total token yang digunakan user hari ini.
 * @param {string} userId
 * @returns {Promise<number>}
 */
async function getDailyTokenUsage(userId) {
  const today = new Date().toISOString().split('T')[0];
  
  // Coba dari cache Redis
  const cacheKey = `daily_tokens:${userId}:${today}`;
  const cached = await redis.get(cacheKey);
  if (cached !== null) return parseInt(cached, 10);

  // Aggregate dari Usage collection
  const result = await Usage.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        date: today,
        status: 'success',
      },
    },
    {
      $group: {
        _id: null,
        totalTokens: { $sum: '$totalTokens' },
      },
    },
  ]);

  const total = result[0]?.totalTokens || 0;
  
  // Cache sampai tengah malam
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const secondsUntilMidnight = Math.floor((midnight - now) / 1000);
  
  await redis.setex(cacheKey, secondsUntilMidnight, total.toString());
  
  return total;
}

module.exports = {
  getUserCredit,
  checkCreditSufficiency,
  deductCreditAtomic,
  addCreditAtomic,
  rollbackCreditForRefund,
  invalidateCreditCache,
  getDailyTokenUsage,
};
