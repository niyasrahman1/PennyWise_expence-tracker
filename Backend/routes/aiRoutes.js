const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { chat, clearChats, deleteChat, getChat, listChats } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { chatIdParamSchema, chatRequestSchema } = require('../utils/aiValidation');

const router = express.Router();
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many assistant requests. Please try again later.' },
});

router.use(protect);
router.get('/chats', listChats);
router.delete('/chats', clearChats);
router.get('/chats/:chatId', validate(chatIdParamSchema, 'params'), getChat);
router.delete('/chats/:chatId', validate(chatIdParamSchema, 'params'), deleteChat);
router.post('/chat', validate(chatRequestSchema), chatLimiter, chat);

module.exports = router;
