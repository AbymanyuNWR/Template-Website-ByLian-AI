// ============================================================
// ByLian AI – AI Orchestration Service
// Routing request ke tool yang tepat
// Streaming via Socket.io + atomic credit deduction
// Redis caching untuk response AI yang sama
// ============================================================

const { openai, getModelForPlan, tokensToCredits, estimateTokens } = require('../config/openai');
const { redis } = require('../config/redis');
const { checkCreditSufficiency, deductCreditAtomic } = require('./creditService');
const { buildChatPrompt } = require('../../ai-engine/prompts/chat');
const { buildContentPrompt } = require('../../ai-engine/prompts/content');
const { buildCodePrompt } = require('../../ai-engine/prompts/code');
const { buildDocumentPrompt } = require('../../ai-engine/prompts/document');
const { buildImagePrompt } = require('../../ai-engine/prompts/image');
const logger = require('../utils/logger');

// Cache TTL untuk AI response (5 menit)
const RESPONSE_CACHE_TTL = 300;

/**
 * Build prompt berdasarkan tool yang dipilih.
 * @param {string} tool - Tool ID
 * @param {Object} params - Parameter untuk tool
 * @param {Array} context - Chat history (untuk chat tool)
 * @returns {Array} - OpenAI messages array
 */
function buildPromptForTool(tool, params, context = []) {
  const toolRoutes = {
    chat: () => buildChatPrompt(params, context),
    // Content tools
    blog_generator: () => buildContentPrompt('blog', params),
    seo_article: () => buildContentPrompt('seo_article', params),
    social_media: () => buildContentPrompt('social_media', params),
    marketing_copy: () => buildContentPrompt('marketing_copy', params),
    email_generator: () => buildContentPrompt('email', params),
    product_description: () => buildContentPrompt('product_description', params),
    headline: () => buildContentPrompt('headline', params),
    ad_copy: () => buildContentPrompt('ad_copy', params),
    newsletter: () => buildContentPrompt('newsletter', params),
    content_rewrite: () => buildContentPrompt('rewrite', params),
    // Code tools
    code_generator: () => buildCodePrompt('generate', params),
    code_explain: () => buildCodePrompt('explain', params),
    bug_finder: () => buildCodePrompt('bug_find', params),
    refactor: () => buildCodePrompt('refactor', params),
    doc_generator: () => buildCodePrompt('doc_generate', params),
    api_doc: () => buildCodePrompt('api_doc', params),
    sql_generator: () => buildCodePrompt('sql', params),
    regex_generator: () => buildCodePrompt('regex', params),
    code_converter: () => buildCodePrompt('convert', params),
    unit_test: () => buildCodePrompt('unit_test', params),
    // Document tools
    pdf_summarizer: () => buildDocumentPrompt('summarize', params),
    doc_analyzer: () => buildDocumentPrompt('analyze', params),
    meeting_summary: () => buildDocumentPrompt('meeting', params),
    keyword_extract: () => buildDocumentPrompt('keyword', params),
    sentiment: () => buildDocumentPrompt('sentiment', params),
    report_generator: () => buildDocumentPrompt('report', params),
    translate: () => buildDocumentPrompt('translate', params),
    doc_qa: () => buildDocumentPrompt('qa', params),
    text_classify: () => buildDocumentPrompt('classify', params),
  };

  const builder = toolRoutes[tool];
  if (!builder) throw new Error(`Tool '${tool}' tidak ditemukan`);
  return builder();
}

/**
 * Buat cache key unik berdasarkan tool + params.
 * Untuk menghindari panggil API yang sama dua kali.
 * @param {string} tool
 * @param {Object} params
 * @returns {string}
 */
function buildCacheKey(tool, params) {
  const paramsStr = JSON.stringify(params, Object.keys(params).sort());
  const hash = Buffer.from(paramsStr).toString('base64').slice(0, 32);
  return `ai_cache:${tool}:${hash}`;
}

/**
 * Proses AI request NON-STREAMING.
 * Digunakan untuk content, code, document tools (bukan chat).
 * @param {Object} jobData - Data job dari BullMQ
 * @param {Object} io - Socket.io instance
 * @returns {Promise<{content: string, tokensUsed: number, creditDeducted: number}>}
 */
async function processAIRequest(jobData, io) {
  const { userId, tool, params, context, userPlan, jobId } = jobData;
  const startTime = Date.now();

  try {
    // ── Step 1: Build messages ──────────────────────────
    const messages = buildPromptForTool(tool, params, context);

    // ── Step 2: Cek cache (kecuali untuk chat) ──────────
    if (tool !== 'chat') {
      const cacheKey = buildCacheKey(tool, params);
      const cached = await redis.get(cacheKey);
      if (cached) {
        logger.debug('💾 AI Cache hit', { tool, cacheKey });
        const cachedData = JSON.parse(cached);
        // Tetap deduct credit meski dari cache karena user sudah "request"
        await deductCreditAtomic(userId, cachedData.creditDeducted, {
          tool,
          ...cachedData.usage,
          jobId,
          prompt: messages[messages.length - 1]?.content || '',
        });
        return cachedData;
      }
    }

    // ── Step 3: Estimasi credit & cek kecukupan ────────
    const estimatedTokens = estimateTokens(messages.map(m => m.content).join(' ')) * 2;
    const creditCheck = await checkCreditSufficiency(userId, estimatedTokens);
    if (!creditCheck.sufficient) {
      const error = new Error('Kredit Anda tidak mencukupi. Silakan beli credit atau upgrade plan untuk melanjutkan.');
      error.code = 'CREDIT_INSUFFICIENT';
      error.statusCode = 402;
      throw error;
    }

    // ── Step 4: Call OpenAI ─────────────────────────────
    const model = getModelForPlan(userPlan);
    const response = await openai.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 4096,
    });

    const content = response.choices[0]?.message?.content || '';
    const usage = response.usage;
    const responseTime = Date.now() - startTime;

    // ── Step 5: Deduct credit atomic ────────────────────
    const creditDeducted = tokensToCredits(usage.total_tokens);
    await deductCreditAtomic(userId, creditDeducted, {
      tool,
      promptTokens: usage.prompt_tokens,
      completionTokens: usage.completion_tokens,
      totalTokens: usage.total_tokens,
      model,
      responseTime,
      jobId,
      prompt: messages[messages.length - 1]?.content?.substring(0, 500) || '',
    });

    const result = {
      content,
      tokensUsed: usage.total_tokens,
      creditDeducted,
      responseTime,
      model,
      usage: {
        promptTokens: usage.prompt_tokens,
        completionTokens: usage.completion_tokens,
        totalTokens: usage.total_tokens,
        model,
        responseTime,
      },
    };

    // ── Step 6: Simpan ke cache (bukan chat) ────────────
    if (tool !== 'chat') {
      const cacheKey = buildCacheKey(tool, params);
      await redis.setex(cacheKey, RESPONSE_CACHE_TTL, JSON.stringify(result));
    }

    logger.info('✅ AI request berhasil', {
      userId,
      tool,
      tokensUsed: usage.total_tokens,
      creditDeducted,
      responseTime,
    });

    return result;
  } catch (error) {
    logger.error('❌ AI request gagal', {
      userId,
      tool,
      error: error.message,
      jobId,
    });
    throw error;
  }
}

/**
 * Proses AI Chat dengan STREAMING via Socket.io.
 * Chunk dikirim setiap kali ada data dari OpenAI stream.
 * @param {Object} data
 * @param {Object} io - Socket.io instance
 * @param {string} socketId - Socket ID user untuk emit back
 */
async function processStreamingChat(data, io, socketId) {
  const { userId, message, threadId, context, userPlan, jobId } = data;
  const startTime = Date.now();

  // Emit start event ke user
  io.of('/user').to(socketId).emit('ai:stream:start', { threadId, jobId });

  try {
    const messages = buildPromptForTool('chat', { message }, context);
    const model = getModelForPlan(userPlan);

    // Credit pre-check
    const estimatedTokens = estimateTokens(messages.map(m => m.content).join(' ')) * 2;
    const creditCheck = await checkCreditSufficiency(userId, estimatedTokens);
    if (!creditCheck.sufficient) {
      io.of('/user').to(socketId).emit('ai:stream:error', {
        message: 'Kredit Anda tidak mencukupi. Silakan beli credit atau upgrade plan.',
        code: 'CREDIT_INSUFFICIENT',
      });
      return;
    }

    // OpenAI streaming
    const stream = await openai.chat.completions.create({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 4096,
      stream: true,
    });

    let fullContent = '';
    let totalTokens = 0;

    // Emit setiap chunk ke user via socket
    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || '';
      if (delta) {
        fullContent += delta;
        io.of('/user').to(socketId).emit('ai:stream:chunk', {
          chunk: delta,
          threadId,
          jobId,
        });
      }

      // Capture usage dari chunk terakhir
      if (chunk.usage) {
        totalTokens = chunk.usage.total_tokens || 0;
      }
    }

    // Estimasi token jika tidak ada usage data
    if (totalTokens === 0) {
      totalTokens = Math.ceil(fullContent.length / 4) + estimatedTokens;
    }

    const responseTime = Date.now() - startTime;
    const creditDeducted = tokensToCredits(totalTokens);

    // Deduct credit setelah streaming selesai
    await deductCreditAtomic(userId, creditDeducted, {
      tool: 'chat',
      totalTokens,
      model,
      responseTime,
      jobId,
      prompt: message.substring(0, 500),
    });

    // Emit done event dengan full content dan credit info
    io.of('/user').to(socketId).emit('ai:stream:done', {
      content: fullContent,
      threadId,
      jobId,
      tokensUsed: totalTokens,
      creditDeducted,
      responseTime,
    });

    logger.info('✅ AI stream chat selesai', { userId, totalTokens, creditDeducted, responseTime });
  } catch (error) {
    logger.error('❌ AI stream error', { userId, error: error.message });
    io.of('/user').to(socketId).emit('ai:stream:error', {
      message: error.message || 'Terjadi kesalahan saat memproses permintaan AI Anda.',
      code: error.code || 'AI_ERROR',
    });
  }
}

module.exports = { processAIRequest, processStreamingChat, buildPromptForTool };
