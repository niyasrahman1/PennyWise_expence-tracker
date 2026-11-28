import api from '../api/axios.js';

export async function listConversations() {
  const response = await api.get('/ai/chats');
  if (!Array.isArray(response.data.conversations)) {
    throw new Error('The assistant returned invalid conversation history.');
  }
  return response.data.conversations;
}

export async function getConversation(chatId) {
  const response = await api.get(`/ai/chats/${encodeURIComponent(chatId)}`);
  const conversation = response.data.conversation;
  if (!conversation || !Array.isArray(conversation.messages)) {
    throw new Error('The assistant returned an invalid conversation.');
  }
  return conversation;
}

export async function deleteConversation(chatId) {
  await api.delete(`/ai/chats/${encodeURIComponent(chatId)}`);
}

export async function clearConversations() {
  const response = await api.delete('/ai/chats');
  return response.data.deletedCount;
}

export async function getAssistantResponse(message, chatId) {
  const content = String(message || '').trim();
  if (!content) {
    throw new Error('Enter a question before sending.');
  }

  const payload = { message: content };
  if (chatId) payload.chatId = chatId;
  const response = await api.post('/ai/chat', payload);
  const { chatId: savedChatId, userMessage, assistantMessage } = response.data;
  if (
    typeof savedChatId !== 'string'
    || userMessage?.role !== 'user'
    || assistantMessage?.role !== 'assistant'
    || typeof assistantMessage.content !== 'string'
  ) {
    throw new Error('The assistant returned an invalid response.');
  }
  return response.data;
}
