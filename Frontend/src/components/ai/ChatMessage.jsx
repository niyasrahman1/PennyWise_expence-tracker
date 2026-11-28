import Icon from '../Icons.jsx';

function messageTime(value) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

function renderInline(text, keyPrefix) {
  const tokens = text.split(/(\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\n]+\*)/g);
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      return <strong key={key}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return <code key={key}>{token.slice(1, -1)}</code>;
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={key}>{token.slice(1, -1)}</em>;
    }
    return token;
  });
}

function renderMarkdown(content) {
  const blocks = [];
  let paragraph = [];
  let listItems = [];
  let listType = '';

  function flushParagraph() {
    if (paragraph.length === 0) return;
    blocks.push(
      <p key={`paragraph-${blocks.length}`}>
        {paragraph.map((line, index) => (
          <span key={`line-${index}`}>
            {index > 0 && <br />}
            {renderInline(line, `paragraph-${blocks.length}-${index}`)}
          </span>
        ))}
      </p>,
    );
    paragraph = [];
  }

  function flushList() {
    if (listItems.length === 0) return;
    const List = listType === 'ordered' ? 'ol' : 'ul';
    blocks.push(
      <List key={`list-${blocks.length}`}>
        {listItems.map((item, index) => (
          <li key={`item-${index}`}>{renderInline(item, `list-${blocks.length}-${index}`)}</li>
        ))}
      </List>,
    );
    listItems = [];
    listType = '';
  }

  content.split(/\r?\n/).forEach((line) => {
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    const unorderedItem = line.match(/^\s*[-*]\s+(.+)$/);
    const orderedItem = line.match(/^\s*\d+\.\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(<h4 key={`heading-${blocks.length}`}>{renderInline(heading[1], `heading-${blocks.length}`)}</h4>);
    } else if (unorderedItem || orderedItem) {
      flushParagraph();
      const nextType = unorderedItem ? 'unordered' : 'ordered';
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unorderedItem || orderedItem)[1]);
    } else if (!line.trim()) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  });
  flushParagraph();
  flushList();
  return blocks;
}

export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';
  return (
    <article className={`chat-message${isUser ? ' user' : ' assistant'}`}>
      <span className="chat-message-avatar">
        <Icon name={isUser ? 'user' : 'spark'} size={16} />
      </span>
      <div className="chat-message-content">
        <div className="chat-message-meta">
          <strong>{isUser ? 'You' : 'Pennywise Assistant'}</strong>
          <time dateTime={message.createdAt}>{messageTime(message.createdAt)}</time>
        </div>
        <div className="chat-message-bubble">{renderMarkdown(message.content)}</div>
      </div>
    </article>
  );
}
