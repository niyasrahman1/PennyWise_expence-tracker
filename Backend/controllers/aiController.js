const Chat = require('../models/chat');
const ollamaService = require('../services/ollamaService');
const { AppError } = require('../utils/AppError');

const MAX_STORED_MESSAGES = 100;
const MAX_CONTEXT_MESSAGES = 12;
const CHAT_LIST_LIMIT = 50;

function presentMessage(message) {
  return {
    id: String(message._id),
    role: message.role,
    content: message.content,
    createdAt: message.createdAt,
  };
}

function presentChat(chat) {
  return {
    id: String(chat._id),
    title: chat.title,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    modelUsage: chat.modelUsage,
  };
}

async function listChats(req, res) {
  const chats = await Chat.find({ user: req.user._id })
    .select('title createdAt updatedAt modelUsage')
    .sort({ updatedAt: -1 })
    .limit(CHAT_LIST_LIMIT)
    .lean();

  res.json({ conversations: chats.map(presentChat) });
}

async function getChat(req, res) {
  const chat = await Chat.findOne({ _id: req.params.chatId, user: req.user._id }).lean();
  if (!chat) throw new AppError(404, 'Conversation not found');

  res.json({
    conversation: {
      id: String(chat._id),
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      messages: chat.messages.map(presentMessage),
      modelUsage: chat.modelUsage,
    },
  });
}

async function deleteChat(req, res) {
  const chat = await Chat.findOneAndDelete({ _id: req.params.chatId, user: req.user._id });
  if (!chat) throw new AppError(404, 'Conversation not found');
  res.json({ deleted: true });
}

async function clearChats(req, res) {
  const result = await Chat.deleteMany({ user: req.user._id });
  res.json({ deletedCount: result.deletedCount });
}

async function chat(req, res) {
  const { message, chatId } = req.body;
  const existingChat = chatId
    ? await Chat.findOne({ _id: chatId, user: req.user._id })
    : null;
  if (chatId && !existingChat) throw new AppError(404, 'Conversation not found');

  const conversation = existingChat || new Chat({ user: req.user._id, messages: [] });
  const history = conversation.messages
    .slice(-MAX_CONTEXT_MESSAGES)
    .map(({ role, content }) => ({ role, content }));
  const { reply, usage } = await ollamaService.generateAssistantResponse({
    message,
    history,
    userId: req.user._id,
  });

  if (conversation.messages.length === 0) {
    conversation.title = message.slice(0, 80);
  }
  conversation.modelUsage.requests += usage.requests;
  conversation.modelUsage.promptTokens += usage.promptTokens;
  conversation.modelUsage.completionTokens += usage.completionTokens;
  conversation.modelUsage.durationMs += usage.durationMs;
  conversation.messages.push(
    { role: 'user', content: message },
    { role: 'assistant', content: reply },
  );
  if (conversation.messages.length > MAX_STORED_MESSAGES) {
    conversation.messages.splice(0, conversation.messages.length - MAX_STORED_MESSAGES);
  }

  try {
    await conversation.save();
  } catch (error) {
    if (error.name === 'VersionError') {
      throw new AppError(409, 'This conversation changed while the reply was being generated. Please try again.');
    }
    throw error;
  }

  const savedUserMessage = conversation.messages[conversation.messages.length - 2];
  const savedAssistantMessage = conversation.messages[conversation.messages.length - 1];
  res.json({
    chatId: String(conversation._id),
    title: conversation.title,
    userMessage: presentMessage(savedUserMessage),
    assistantMessage: presentMessage(savedAssistantMessage),
    updatedAt: conversation.updatedAt,
    modelUsage: conversation.modelUsage,
  });
}

module.exports = { chat, clearChats, deleteChat, getChat, listChats };
