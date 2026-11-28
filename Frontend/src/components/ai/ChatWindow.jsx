import { useEffect, useRef } from 'react';
import Icon from '../Icons.jsx';
import ChatMessage from './ChatMessage.jsx';
import TypingIndicator from './TypingIndicator.jsx';

export default function ChatWindow({ messages, isLoading }) {
  const windowRef = useRef(null);

  useEffect(() => {
    if (windowRef.current) {
      windowRef.current.scrollTop = windowRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  return (
    <div className="chat-window" ref={windowRef} aria-live="polite" aria-relevant="additions">
      {messages.length === 0 ? (
        <div className="chat-welcome">
          <span className="chat-welcome-icon"><Icon name="spark" size={23} /></span>
          <h2>What would you like to understand about your money?</h2>
          <p>Ask about monthly spending, your highest expense categories, or budget progress. Answers are based on a summary of your account data.</p>
        </div>
      ) : (
        messages.map((message) => <ChatMessage key={message.id} message={message} />)
      )}
      {isLoading && <TypingIndicator />}
    </div>
  );
}
