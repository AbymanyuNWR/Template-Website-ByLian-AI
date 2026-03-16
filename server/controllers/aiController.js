// ============================================================
// ByLian AI – AI Controller
// Semua endpoint AI tools: Chat, Content, Code, Document, Image
// Routing ke BullMQ queue atau streaming langsung
// ============================================================

const { v4: uuidv4 } = require('uuid');
const Chat = require('../models/Chat');
const { addAIJob, PRIORITY } = require('../config/bullmq');
const { processStreamingChat } = require('../services/aiOrchestration');
const { checkCreditSufficiency } = require('../services/creditService');
const { openai } = require('../config/openai');
const { buildImagePrompt } = require('../../ai-engine/prompts/image');
const { sendSuccess, sendError, parsePagination, paginationMeta } = require('../utils/response');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

/**
 * POST /api/v1/ai/chat
 * AI Chat dengan streaming via Socket.io
 */
async function chat(req, res) {
  const { message, threadId, model } = req.body;
  const userId = req.user._id.toString();
  const socketId = req.headers['x-socket-id']; // Frontend kirim socket ID di header

  if (!socketId) {
    return sendError(res, {
      message: 'Socket ID diperlukan untuk chat streaming.',
      statusCode: 400,
      code: 'SOCKET_ID_REQUIRED',
    });
  }

  // Buat atau ambil thread yang ada
  const currentThreadId = threadId || uuidv4();

  // Ambil context (10 pesan terakhir) dari database
  let context = [];
  if (threadId) {
    const existingChat = await Chat.findOne({ userId, threadId });
    if (existingChat) {
      context = existingChat.messages.slice(-10);
    }
  } else {
    // Buat chat baru
    const title = message.substring(0, 80).trim();
    await Chat.create({
      userId,
      threadId: currentThreadId,
      title: title || 'Percakapan Baru',
      tool: 'chat',
    });
  }

  // Simpan pesan user ke database
  await Chat.findOneAndUpdate(
    { userId, threadId: currentThreadId },
    {
      $push: {
        messages: {
          role: 'user',
          content: message,
          createdAt: new Date(),
        },
      },
    }
  );

  // Proses streaming (tidak await – langsung return response HTTP)
  // Streaming dikirim via Socket.io bukan HTTP response
  const io = req.app.get('io');
  processStreamingChat(
    {
      userId,
      message,
      threadId: currentThreadId,
      context,
      userPlan: req.user.plan,
      jobId: uuidv4(),
    },
    io,
    socketId
  )
    .then(async () => {
      // Simpan respons AI ke database setelah selesai
      // Ini done di socket handler, bukan di sini
    })
    .catch((err) => {
      logger.error('Chat streaming error', { userId, error: err.message });
    });

  return sendSuccess(res, {
    message: 'Permintaan chat sedang diproses via streaming.',
    data: { threadId: currentThreadId },
  });
}

/**
 * POST /api/v1/ai/generate
 * Generate konten AI (non-streaming) – masuk ke BullMQ queue
 */
async function generate(req, res) {
  const { tool, params, priority: requestPriority } = req.body;
  const userId = req.user._id.toString();
  const socketId = req.headers['x-socket-id'];

  // Mapping priority berdasarkan tool type
  const toolPriority = {
    chat: PRIORITY.HIGH,
    blog_generator: PRIORITY.MEDIUM,
    seo_article: PRIORITY.MEDIUM,
    social_media: PRIORITY.MEDIUM,
    code_generator: PRIORITY.MEDIUM,
    pdf_summarizer: PRIORITY.LOW,
    doc_analyzer: PRIORITY.LOW,
    image_generator: PRIORITY.MEDIUM,
  };

  const jobPriority = toolPriority[tool] || PRIORITY.MEDIUM;

  // Tambah ke BullMQ queue
  const job = await addAIJob(
    tool,
    {
      userId,
      tool,
      params,
      userPlan: req.user.plan,
      socketId,
      jobId: uuidv4(),
    },
    jobPriority
  );

  return sendSuccess(res, {
    message: 'Permintaan AI Anda sedang diproses. Hasilnya akan segera tampil.',
    data: { jobId: job.id, tool },
  });
}

/**
 * POST /api/v1/ai/image
 * Generate gambar dengan DALL-E
 */
async function generateImage(req, res) {
  const { type = 'general', params } = req.body;
  const userId = req.user._id.toString();

  // Cek credit (image generation = 5 credit per request)
  const IMAGE_CREDIT_COST = 5;
  const creditCheck = await checkCreditSufficiency(userId, IMAGE_CREDIT_COST * 1000);
  if (!creditCheck.sufficient) {
    return sendError(res, {
      message: 'Kredit tidak mencukupi untuk generate gambar. Diperlukan minimal 5 credit.',
      statusCode: 402,
      code: 'CREDIT_INSUFFICIENT',
    });
  }

  // Build DALL-E prompt
  const imageConfig = buildImagePrompt(type, params);

  // Generate dengan OpenAI DALL-E
  const response = await openai.images.generate({
    model: 'dall-e-3',
    prompt: imageConfig.prompt,
    size: imageConfig.size || '1024x1024',
    quality: imageConfig.quality || 'hd',
    n: 1,
    response_format: 'url',
  });

  const imageUrl = response.data[0]?.url;
  const revisedPrompt = response.data[0]?.revised_prompt;

  // Deduct credit untuk image generation
  const { deductCreditAtomic } = require('../services/creditService');
  await deductCreditAtomic(userId, IMAGE_CREDIT_COST, {
    tool: 'image_generator',
    totalTokens: IMAGE_CREDIT_COST * 1000,
    model: 'dall-e-3',
    prompt: imageConfig.prompt.substring(0, 500),
  });

  return sendSuccess(res, {
    message: 'Gambar berhasil digenerate!',
    data: {
      imageUrl,
      revisedPrompt,
      creditDeducted: IMAGE_CREDIT_COST,
    },
  });
}

/**
 * GET /api/v1/ai/history
 * Ambil riwayat chat user dengan pagination
 */
async function getChatHistory(req, res) {
  const { page, limit, skip } = parsePagination(req.query);
  const { search, tool } = req.query;
  const userId = req.user._id;

  const query = { userId, isArchived: false };
  if (tool) query.tool = tool;

  // Full-text search
  if (search) {
    query.$text = { $search: search };
  }

  const [chats, total] = await Promise.all([
    Chat.find(query)
      .select('threadId title tool totalMessages totalTokens tags createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Chat.countDocuments(query),
  ]);

  return sendSuccess(res, {
    data: { chats },
    meta: paginationMeta({ total, page, limit }),
  });
}

/**
 * GET /api/v1/ai/chat/:threadId
 * Ambil detail semua pesan dalam thread
 */
async function getThread(req, res) {
  const { threadId } = req.params;
  const userId = req.user._id;

  const chat = await Chat.findOne({ userId, threadId });
  if (!chat) {
    throw new AppError('Thread tidak ditemukan', 404, 'THREAD_NOT_FOUND');
  }

  return sendSuccess(res, { data: { chat } });
}

/**
 * DELETE /api/v1/ai/chat/:threadId
 */
async function deleteThread(req, res) {
  const { threadId } = req.params;
  const userId = req.user._id;

  const chat = await Chat.findOneAndDelete({ userId, threadId });
  if (!chat) {
    throw new AppError('Thread tidak ditemukan', 404);
  }

  return sendSuccess(res, { message: 'Percakapan berhasil dihapus.' });
}

/**
 * POST /api/v1/ai/chat/:threadId/share
 * Buat link publik untuk thread
 */
async function shareThread(req, res) {
  const { threadId } = req.params;
  const userId = req.user._id;

  const shareKey = uuidv4().replace(/-/g, '').substring(0, 20);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 hari

  const chat = await Chat.findOneAndUpdate(
    { userId, threadId },
    { isShared: true, shareKey, shareExpiresAt: expiresAt },
    { new: true }
  );

  if (!chat) {
    throw new AppError('Thread tidak ditemukan', 404);
  }

  return sendSuccess(res, {
    message: 'Link sharing berhasil dibuat. Berlaku 7 hari.',
    data: {
      shareUrl: `${process.env.FRONTEND_URL}/shared/chat/${shareKey}`,
      expiresAt,
    },
  });
}

module.exports = { chat, generate, generateImage, getChatHistory, getThread, deleteThread, shareThread };
