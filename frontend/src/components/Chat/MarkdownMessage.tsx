import React from 'react';

interface MarkdownMessageProps {
  content: string;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content }) => {
  // Helper to parse inline styles (**bold**, *italic*, `code`)
  const renderInline = (text: string): React.ReactNode[] => {
    // Regex for bold, italic, code
    const parts: React.ReactNode[] = [];
    // Tokenizer regex for **bold**, *italic*, `code`
    const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      // Add preceding plain text
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`${match.index}-b`} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={`${match.index}-i`} style={{ fontStyle: 'italic' }}>
            {token.slice(1, -1)}
          </em>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={`${match.index}-c`}
            style={{
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              padding: '0.1rem 0.35rem',
              borderRadius: '4px',
              fontFamily: 'monospace',
              fontSize: '0.85em',
              color: 'var(--accent-primary)',
            }}
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inList: 'ul' | 'ol' | null = null;
  let listItems: React.ReactNode[] = [];

  const flushList = () => {
    if (inList && listItems.length > 0) {
      if (inList === 'ul') {
        elements.push(
          <ul
            key={`ul-${elements.length}`}
            style={{
              margin: '0.4rem 0',
              paddingLeft: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            {listItems}
          </ul>
        );
      } else {
        elements.push(
          <ol
            key={`ol-${elements.length}`}
            style={{
              margin: '0.4rem 0',
              paddingLeft: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
            }}
          >
            {listItems}
          </ol>
        );
      }
      listItems = [];
      inList = null;
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    // Check header 3 or 2
    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h4
          key={`h4-${idx}`}
          style={{
            fontSize: '0.95rem',
            fontWeight: 700,
            margin: '0.75rem 0 0.35rem 0',
            color: 'var(--text-primary)',
          }}
        >
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h3
          key={`h3-${idx}`}
          style={{
            fontSize: '1.05rem',
            fontWeight: 700,
            margin: '0.85rem 0 0.4rem 0',
            color: 'var(--text-primary)',
          }}
        >
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      return;
    }

    // Check bullet list item
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (inList !== 'ul') {
        flushList();
        inList = 'ul';
      }
      listItems.push(
        <li key={`li-${idx}`} style={{ lineHeight: 1.55 }}>
          {renderInline(trimmed.slice(2))}
        </li>
      );
      return;
    }

    // Check numbered list item (e.g. "1. ")
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      if (inList !== 'ol') {
        flushList();
        inList = 'ol';
      }
      listItems.push(
        <li key={`oli-${idx}`} style={{ lineHeight: 1.55 }}>
          {renderInline(numMatch[2])}
        </li>
      );
      return;
    }

    // Regular line
    flushList();
    if (trimmed === '') {
      elements.push(<div key={`sp-${idx}`} style={{ height: '0.4rem' }} />);
    } else {
      elements.push(
        <p key={`p-${idx}`} style={{ margin: '0 0 0.35rem 0', lineHeight: 1.6 }}>
          {renderInline(line)}
        </p>
      );
    }
  });

  flushList();

  return <div style={{ display: 'flex', flexDirection: 'column' }}>{elements}</div>;
};
