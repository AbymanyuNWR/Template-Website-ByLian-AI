// ============================================================
// ByLian AI – AI Routes
// ============================================================

const express = require('express');
const router = express.Router();
const { chat, generate, generateImage, getChatHistory, getThread, deleteThread, shareThread } = require('../../controllers/aiController');
const { authenticate } = require('../../middleware/auth');
const { aiRateLimit } = require('../../middleware/rateLimitRedis');
const { validate, schemas } = require('../../middleware/validate');

// Semua AI routes memerlukan autentikasi
router.use(authenticate);
router.use(aiRateLimit);

// Chat streaming
router.post('/chat', validate(schemas.chatMessage), chat);

// Content / Code / Document generation (via queue)
router.post('/generate', validate(schemas.contentGenerate), generate);

// Image generation (direct, tidak via queue)
router.post('/image', generateImage);

// Chat history & management
router.get('/history', getChatHistory);
router.get('/chat/:threadId', getThread);
router.delete('/chat/:threadId', deleteThread);
router.post('/chat/:threadId/share', shareThread);

module.exports = router;
