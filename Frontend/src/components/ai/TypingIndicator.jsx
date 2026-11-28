import Icon from '../Icons.jsx';

export default function TypingIndicator() {
  return (
    <div className="chat-message assistant typing-message" role="status" aria-label="Assistant is responding">
      <span className="chat-message-avatar"><Icon name="spark" size={16} /></span>
      <div className="typing-indicator" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span className="sr-only">Assistant is responding</span>
    </div>
  );
}
