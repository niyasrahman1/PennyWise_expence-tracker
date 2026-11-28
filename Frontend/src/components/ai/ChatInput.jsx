import { useState } from 'react';
import Icon from '../Icons.jsx';

export default function ChatInput({ disabled, onSend }) {
  const [value, setValue] = useState('');
  const canSend = Boolean(value.trim()) && !disabled;

  function submitMessage(event) {
    event.preventDefault();
    const message = value.trim();
    if (!message || disabled) return;
    setValue('');
    onSend(message);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form className="chat-input-form" onSubmit={submitMessage}>
      <label className="sr-only" htmlFor="assistant-message">Message the AI assistant</label>
      <textarea
        id="assistant-message"
        rows="1"
        maxLength={1000}
        placeholder="Ask a question about spending or budgeting…"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
      />
      <button type="submit" className="chat-send-button" aria-label="Send message" disabled={!canSend}>
        <Icon name="arrow" size={19} />
      </button>
    </form>
  );
}
