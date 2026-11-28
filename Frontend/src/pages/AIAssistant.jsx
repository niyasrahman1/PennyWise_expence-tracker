import { useEffect, useRef, useState } from 'react';
import ChatInput from '../components/ai/ChatInput.jsx';
import ChatWindow from '../components/ai/ChatWindow.jsx';
import SuggestedQuestions from '../components/ai/SuggestedQuestions.jsx';
import Icon from '../components/Icons.jsx';
import WorkspaceLayout from '../components/WorkspaceLayout.jsx';
import {
  clearConversations,
  deleteConversation,
  getAssistantResponse,
  getConversation,
  listConversations,
} from '../services/aiService.js';

function conversationTime(value) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function AIAssistant() {
  const [conversations, setConversations] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(null);
  const requestInProgress = useRef(false);
  const isConversationEmpty = messages.length === 0;

  useEffect(() => {
    let cancelled = false;

    async function loadRecentConversation() {
      try {
        const recentConversations = await listConversations();
        if (cancelled) return;
        setConversations(recentConversations);
        if (recentConversations.length > 0) {
          const recent = await getConversation(recentConversations[0].id);
          if (cancelled) return;
          setActiveChatId(recent.id);
          setMessages(recent.messages);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.response?.data?.message || loadError.message || 'Conversation history could not be loaded.');
        }
      } finally {
        if (!cancelled) setIsHistoryLoading(false);
      }
    }

    void loadRecentConversation();
    return () => {
      cancelled = true;
    };
  }, []);

  async function requestAssistantResponse(message, optimisticMessageId, chatId) {
    setIsLoading(true);
    setError('');
    try {
      const result = await getAssistantResponse(message, chatId);
      setActiveChatId(result.chatId);
      setMessages((current) => [
        ...current.filter((item) => item.id !== optimisticMessageId),
        result.userMessage,
        result.assistantMessage,
      ]);
      setConversations((current) => [
        {
          id: result.chatId,
          title: result.title,
          createdAt: current.find((item) => item.id === result.chatId)?.createdAt || result.updatedAt,
          updatedAt: result.updatedAt,
          modelUsage: result.modelUsage,
        },
        ...current.filter((item) => item.id !== result.chatId),
      ]);
      setRetry(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'The assistant could not respond. Please try again.');
      setRetry({ message, optimisticMessageId, chatId });
    } finally {
      requestInProgress.current = false;
      setIsLoading(false);
    }
  }

  function sendMessage(message) {
    const content = message.trim();
    if (!content || requestInProgress.current || isHistoryLoading) return;
    requestInProgress.current = true;
    const optimisticMessageId = `pending-${Date.now()}`;
    setMessages((current) => [...current, {
      id: optimisticMessageId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    }]);
    void requestAssistantResponse(content, optimisticMessageId, activeChatId);
  }

  function retryResponse() {
    if (!retry || requestInProgress.current) return;
    requestInProgress.current = true;
    void requestAssistantResponse(retry.message, retry.optimisticMessageId, retry.chatId);
  }

  function startNewChat() {
    if (isLoading || isHistoryLoading) return;
    setActiveChatId(null);
    setMessages([]);
    setError('');
    setRetry(null);
  }

  async function openConversation(chatId) {
    if (isLoading || isHistoryLoading) return;
    setIsHistoryLoading(true);
    setError('');
    setRetry(null);
    try {
      const conversation = await getConversation(chatId);
      setActiveChatId(conversation.id);
      setMessages(conversation.messages);
    } catch (loadError) {
      setError(loadError.response?.data?.message || loadError.message || 'Conversation could not be opened.');
    } finally {
      setIsHistoryLoading(false);
    }
  }

  async function removeConversation(chatId) {
    if (isLoading || !window.confirm('Delete this conversation? This cannot be undone.')) return;
    setError('');
    try {
      await deleteConversation(chatId);
      const remaining = conversations.filter((item) => item.id !== chatId);
      setConversations(remaining);
      if (activeChatId === chatId) {
        setMessages([]);
        setActiveChatId(null);
        if (remaining.length > 0) await openConversation(remaining[0].id);
      }
    } catch (deleteError) {
      setError(deleteError.response?.data?.message || deleteError.message || 'Conversation could not be deleted.');
    }
  }

  async function removeAllConversations() {
    if (isLoading || conversations.length === 0 || !window.confirm('Delete all saved conversations? This cannot be undone.')) return;
    setError('');
    try {
      await clearConversations();
      setConversations([]);
      setActiveChatId(null);
      setMessages([]);
      setRetry(null);
    } catch (deleteError) {
      setError(deleteError.response?.data?.message || deleteError.message || 'Conversation history could not be cleared.');
    }
  }

  return (
    <WorkspaceLayout
      title="AI Assistant"
      description="Get a little more clarity about your money."
    >
      <div className="ai-assistant-page">
        <section className="ai-assistant-intro">
          <span className="ai-assistant-intro-icon"><Icon name="spark" size={20} /></span>
          <div>
            <strong>Your personal finance companion</strong>
            <p>Ask questions using your monthly totals, categories, and budgets.</p>
          </div>
          <span className="ai-preview-badge">PRIVATE LOCAL AI</span>
        </section>

        <div className="ai-assistant-workspace">
          <aside className="ai-chat-history" aria-label="Conversation history">
            <div className="ai-chat-history-header">
              <strong>Conversations</strong>
              <button type="button" className="ai-new-chat-button" onClick={startNewChat} disabled={isLoading || isHistoryLoading}>
                <Icon name="plus" size={15} />
                <span>New chat</span>
              </button>
            </div>
            {error && <div className="ai-chat-history-error" role="alert">{error}</div>}
            <div className="ai-chat-history-list" aria-busy={isHistoryLoading}>
              {isHistoryLoading && <p className="ai-history-empty">Loading history…</p>}
              {!isHistoryLoading && conversations.length === 0 && (
                <p className="ai-history-empty">Your saved conversations will appear here.</p>
              )}
              {conversations.map((conversation) => (
                <div className="ai-chat-history-item" key={conversation.id}>
                  <button
                    type="button"
                    className={`ai-chat-history-select${activeChatId === conversation.id ? ' active' : ''}`}
                    onClick={() => void openConversation(conversation.id)}
                    disabled={isLoading || isHistoryLoading}
                    aria-current={activeChatId === conversation.id ? 'page' : undefined}
                  >
                    <strong>{conversation.title}</strong>
                    <span className="ai-chat-history-usage">
                      {(conversation.modelUsage?.requests || 0)} calls / {((conversation.modelUsage?.promptTokens || 0) + (conversation.modelUsage?.completionTokens || 0))} tokens
                    </span>
                    <time dateTime={conversation.updatedAt}>{conversationTime(conversation.updatedAt)}</time>
                  </button>
                  <button
                    type="button"
                    className="ai-chat-history-delete"
                    aria-label={`Delete ${conversation.title}`}
                    title="Delete conversation"
                    onClick={() => void removeConversation(conversation.id)}
                    disabled={isLoading || isHistoryLoading}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="ai-clear-history-button"
              onClick={() => void removeAllConversations()}
              disabled={isLoading || isHistoryLoading || conversations.length === 0}
            >
              Clear all history
            </button>
          </aside>

          <section className="ai-chat-card" aria-label="AI assistant conversation">
            <header className="ai-chat-header">
              <span className="ai-chat-avatar"><Icon name="spark" size={18} /></span>
              <div className="ai-chat-heading">
                <strong>Pennywise Assistant</strong>
                <span>{activeChatId ? 'Conversation saved to your account' : 'Start a new conversation'}</span>
              </div>
              <span className="ai-chat-mode"><i /> Local model</span>
            </header>

            <ChatWindow messages={messages} isLoading={isLoading || isHistoryLoading} />

            <div className="ai-chat-footer">
              {isConversationEmpty && !isHistoryLoading && (
                <SuggestedQuestions disabled={isLoading} onSelect={sendMessage} />
              )}
              {error && (
                <div className="ai-chat-error" role="alert">
                  <span>{error}</span>
                  {retry && (
                    <button type="button" className="text-button" onClick={retryResponse} disabled={isLoading}>
                      Retry
                    </button>
                  )}
                </div>
              )}
              <ChatInput disabled={isLoading || isHistoryLoading} onSend={sendMessage} />
              <p className="ai-chat-disclaimer">
                Chats are saved to your account. Financial details are calculated by the backend and sent only to your local Ollama model.
              </p>
            </div>
          </section>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
