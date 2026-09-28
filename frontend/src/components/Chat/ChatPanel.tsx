import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage, CitationItem, DocumentItem } from '../../types';
import { CitationBadge } from './CitationBadge';
import { MarkdownMessage } from './MarkdownMessage';
import {
  Send,
  Bot,
  User,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Lightbulb,
  Copy,
  Check,
  Edit2,
  RotateCw,
  CornerDownLeft,
  Pin,
  ChevronDown,
  X,
  AtSign,
  FileText,
} from 'lucide-react';

interface ChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (question: string, targetDocId?: string | null) => Promise<void>;
  onCitationClick: (citation: CitationItem) => void;
  documentCount: number;
  documents?: DocumentItem[];
  selectedDocId?: string | null;
  onSelectDoc?: (docId: string | null) => void;
  pinnedDocIds?: string[];
  onTogglePinDoc?: (docId: string) => void;
  onClearPinnedDocs?: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  isLoading,
  onSendMessage,
  onCitationClick,
  documentCount,
  documents = [],
  selectedDocId = null,
  onSelectDoc,
  pinnedDocIds = [],
  onTogglePinDoc,
  onClearPinnedDocs,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editInput, setEditInput] = useState<string>('');
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [showMentionMenu, setShowMentionMenu] = useState<boolean>(false);
  const [showPinMenu, setShowPinMenu] = useState<boolean>(false);
  const [mentionQuery, setMentionQuery] = useState<string>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const readyDocs = documents.filter((d) => d.status === 'ready');
  const pinnedDocs = documents.filter((d) => pinnedDocIds.includes(d.id));
  const activePinnedDoc = documents.find((d) => d.id === selectedDocId) || null;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInput(val);

    const lastAtIdx = val.lastIndexOf('@');
    if (lastAtIdx !== -1) {
      const afterAt = val.slice(lastAtIdx + 1);
      if (!afterAt.includes(' ')) {
        setMentionQuery(afterAt.toLowerCase());
        setShowMentionMenu(true);
        return;
      }
    }
    setShowMentionMenu(false);
  };

  const handleSelectMentionDoc = (doc: DocumentItem) => {
    if (!pinnedDocIds.includes(doc.id)) {
      onTogglePinDoc?.(doc.id);
    }
    onSelectDoc?.(doc.id);
    const lastAtIdx = input.lastIndexOf('@');
    if (lastAtIdx !== -1) {
      const newVal = input.slice(0, lastAtIdx).trimEnd();
      setInput(newVal ? `${newVal} ` : '');
    }
    setShowMentionMenu(false);
    inputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const q = input.trim();
    setInput('');
    setShowMentionMenu(false);
    await onSendMessage(q, selectedDocId);
  };

  const handleSuggestionClick = (suggestion: string) => {
    onSendMessage(suggestion, selectedDocId);
  };

  const handleCopyMessage = async (msgId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(msgId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setEditInput(msg.content);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditInput('');
  };

  const handleSaveAndResend = async () => {
    if (!editInput.trim() || isLoading) return;
    const newQuestion = editInput.trim();
    setEditingId(null);
    setEditInput('');
    await onSendMessage(newQuestion, selectedDocId);
  };

  const handleRetryMessage = async (index: number) => {
    if (isLoading) return;
    // Find the previous user message before this assistant message
    let queryToRetry = '';
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        queryToRetry = messages[i].content;
        break;
      }
    }
    if (queryToRetry) {
      await onSendMessage(queryToRetry, selectedDocId);
    }
  };

  return (
    <div
      style={{
        flex: 1,
        height: 'calc(100vh - 60px)',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
        position: 'relative',
        minWidth: '340px',
      }}
    >
      {/* Pinned Document Context Bar */}
      <div
        style={{
          backgroundColor: 'var(--bg-app)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '0.45rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          fontSize: '0.8rem',
          zIndex: 15,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', flex: 1, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-primary)', fontWeight: 600, fontSize: '0.75rem' }}>
            <Pin size={13} style={{ transform: 'rotate(-45deg)' }} />
            <span>Target Context:</span>
          </div>

          {pinnedDocs.length === 0 ? (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              All uploaded documents (Broad Search) — Pin docs to ground query
            </span>
          ) : (
            pinnedDocs.map((doc) => (
              <div
                key={doc.id}
                onClick={() => onSelectDoc?.(doc.id)}
                title={`Inspect ${doc.filename} in PDF Viewer`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '12px',
                  backgroundColor: 'var(--accent-surface)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--accent-primary)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  maxWidth: '200px',
                }}
              >
                <FileText size={12} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {doc.filename}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePinDoc?.(doc.id);
                  }}
                  title="Unpin document"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--accent-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0,
                    marginLeft: '2px',
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pin Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
          {pinnedDocs.length > 0 && (
            <button
              onClick={onClearPinnedDocs}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.725rem',
                cursor: 'pointer',
                padding: '0.2rem 0.4rem',
                borderRadius: '4px',
              }}
              title="Unpin all documents"
            >
              Clear All
            </button>
          )}

          {/* Quick Pin Selector Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowPinMenu(!showPinMenu)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.25rem 0.55rem',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Pin size={12} />
              <span>+ Pin Doc</span>
              <ChevronDown size={12} />
            </button>

            {showPinMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '0.35rem',
                  width: '240px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-lg)',
                  borderRadius: '8px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  zIndex: 50,
                  padding: '0.35rem',
                }}
              >
                {readyDocs.length === 0 ? (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.5rem', textAlign: 'center' }}>No ready documents</p>
                ) : (
                  readyDocs.map((doc) => {
                    const isPinned = pinnedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        onClick={() => {
                          onTogglePinDoc?.(doc.id);
                          setShowPinMenu(false);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '0.4rem 0.5rem',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: isPinned ? 'var(--accent-surface)' : 'transparent',
                          color: isPinned ? 'var(--accent-primary)' : 'var(--text-primary)',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <FileText size={13} />
                          {doc.filename}
                        </span>
                        {isPinned && <Check size={13} />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.5rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              margin: 'auto',
              textAlign: 'center',
              maxWidth: '460px',
              padding: '1.5rem',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: 'var(--accent-surface)',
                color: 'var(--accent-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <Sparkles size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
              Ask your documents anything
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
              Every answer is 100% grounded in your uploaded PDFs with exact, click-to-verify page citations and canvas spotlights.
            </p>

            {documentCount === 0 ? (
              <div
                style={{
                  backgroundColor: 'var(--color-warning-surface)',
                  border: '1px solid var(--color-warning)',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  fontSize: '0.8rem',
                  color: 'var(--color-warning)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  textAlign: 'left',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <span>Upload a PDF from the sidebar to start asking questions.</span>
              </div>
            ) : (
              <div style={{ textAlign: 'left' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    color: 'var(--text-muted)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    marginBottom: '0.6rem',
                  }}
                >
                  <Lightbulb size={13} />
                  <span>Suggested Questions</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {[
                    'What are the core operating principles of DocQuery?',
                    'How does the Cosine Similarity threshold prevent hallucinations?',
                    'Explain bagging vs boosting algorithms and cite pages.',
                    'What are the user cohorts and key personas?',
                  ].map((sugg, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestionClick(sugg)}
                      disabled={isLoading}
                      style={{
                        textAlign: 'left',
                        padding: '0.55rem 0.85rem',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-app)',
                        color: 'var(--text-secondary)',
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--accent-primary)';
                        e.currentTarget.style.color = 'var(--text-primary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-subtle)';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }}
                    >
                      💬 {sugg}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            const isEditing = editingId === msg.id;
            const isHovered = hoveredMessageId === msg.id;
            const isCopied = copiedId === msg.id;

            return (
              <div
                key={msg.id}
                onMouseEnter={() => setHoveredMessageId(msg.id)}
                onMouseLeave={() => setHoveredMessageId(null)}
                style={{
                  display: 'flex',
                  gap: '0.75rem',
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: isUser ? '85%' : '92%',
                  position: 'relative',
                }}
              >
                {/* Assistant Bot Icon */}
                {!isUser && (
                  <div
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      backgroundColor: msg.has_refusal ? 'var(--bg-surface-elevated)' : 'var(--accent-surface)',
                      color: msg.has_refusal ? 'var(--color-refusal)' : 'var(--accent-primary)',
                      border: `1px solid ${msg.has_refusal ? 'var(--border-strong)' : 'var(--accent-border)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  >
                    {msg.has_refusal ? <ShieldCheck size={16} /> : <Bot size={16} />}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '100%' }}>
                  {/* Message Bubble or Inline Editor */}
                  {isEditing ? (
                    <div
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        border: '1.5px solid var(--accent-primary)',
                        borderRadius: '12px',
                        padding: '0.75rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                        boxShadow: 'var(--shadow-md)',
                      }}
                    >
                      <textarea
                        value={editInput}
                        onChange={(e) => setEditInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSaveAndResend();
                          } else if (e.key === 'Escape') {
                            handleCancelEdit();
                          }
                        }}
                        rows={3}
                        autoFocus
                        style={{
                          width: '100%',
                          border: 'none',
                          outline: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '0.88rem',
                          resize: 'vertical',
                          fontFamily: 'inherit',
                        }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                        <button
                          onClick={handleCancelEdit}
                          style={{
                            padding: '0.3rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSaveAndResend}
                          disabled={isLoading || !editInput.trim()}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            padding: '0.3rem 0.75rem',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--text-inverse)',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: isLoading || !editInput.trim() ? 'not-allowed' : 'pointer',
                          }}
                        >
                          <CornerDownLeft size={13} />
                          <span>Save & Resend</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '0.85rem 1.1rem',
                        borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        backgroundColor: isUser
                          ? 'var(--accent-primary)'
                          : msg.has_refusal
                          ? 'var(--bg-surface-elevated)'
                          : 'var(--bg-card)',
                        color: isUser ? 'var(--text-inverse)' : 'var(--text-primary)',
                        border: isUser ? 'none' : `1px solid ${msg.has_refusal ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                        boxShadow: 'var(--shadow-sm)',
                        fontSize: '0.9rem',
                        lineHeight: 1.6,
                        position: 'relative',
                      }}
                    >
                      {isUser ? (
                        <>
                          {msg.pinned_doc_name && (
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                fontSize: '0.7rem',
                                fontWeight: 600,
                                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                                color: '#ffffff',
                                padding: '0.15rem 0.55rem',
                                borderRadius: '12px',
                                marginBottom: '0.4rem',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                              }}
                            >
                              <Pin size={10} />
                              <span>Scoped to: {msg.pinned_doc_name}</span>
                            </div>
                          )}
                          <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                        </>
                      ) : (
                        <MarkdownMessage content={msg.content} />
                      )}
                    </div>
                  )}

                  {/* Citations list */}
                  {!isUser && msg.citations && msg.citations.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.2rem', marginTop: '0.25rem' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', marginRight: '0.4rem' }}>
                        Sources:
                      </span>
                      {msg.citations.map((cit, idx) => (
                        <CitationBadge
                          key={`${cit.chunk_id}_${idx}`}
                          citation={cit}
                          onClick={onCitationClick}
                        />
                      ))}
                    </div>
                  )}

                  {/* Message Footer Actions Toolbar (Copy, Edit, Retry, Latency) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isUser ? 'flex-end' : 'space-between',
                      gap: '0.5rem',
                      fontSize: '0.675rem',
                      color: 'var(--text-muted)',
                      minHeight: '22px',
                    }}
                  >
                    {!isUser && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        {msg.latency_ms && (
                          <>
                            <Clock size={11} />
                            <span>{msg.latency_ms}ms</span>
                            <span>•</span>
                            <span>100% Grounded</span>
                          </>
                        )}
                      </div>
                    )}

                    {/* Action Buttons Toolbar */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        opacity: isHovered || isCopied ? 1 : 0.4,
                        transition: 'opacity 0.15s ease',
                      }}
                    >
                      {/* Copy Button */}
                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        title="Copy text to clipboard"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: 'none',
                          border: 'none',
                          padding: '2px 5px',
                          borderRadius: '4px',
                          color: isCopied ? 'var(--color-success)' : 'var(--text-muted)',
                          cursor: 'pointer',
                          fontSize: '0.68rem',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isCopied ? <Check size={12} /> : <Copy size={12} />}
                        <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                      </button>

                      {/* Edit Button (User Messages) */}
                      {isUser && !isEditing && (
                        <button
                          onClick={() => handleStartEdit(msg)}
                          title="Edit and resend question"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            background: 'none',
                            border: 'none',
                            padding: '2px 5px',
                            borderRadius: '4px',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            fontSize: '0.68rem',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Edit2 size={12} />
                          <span>Edit</span>
                        </button>
                      )}

                      {/* Retry Button (Assistant Messages) */}
                      {!isUser && (
                        <button
                          onClick={() => handleRetryMessage(index)}
                          disabled={isLoading}
                          title="Regenerate grounded answer"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            background: 'none',
                            border: 'none',
                            padding: '2px 5px',
                            borderRadius: '4px',
                            color: 'var(--text-muted)',
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            fontSize: '0.68rem',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <RotateCw size={12} />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* User Avatar */}
                {isUser && (
                  <div
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-inverse)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  >
                    <User size={16} />
                  </div>
                )}
              </div>
            );
          })
        )}

        {isLoading && (
          <div style={{ display: 'flex', gap: '0.75rem', alignSelf: 'flex-start' }}>
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                backgroundColor: 'var(--accent-surface)',
                color: 'var(--accent-primary)',
                border: '1px solid var(--accent-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Bot size={16} />
            </div>
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '14px',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent-primary)',
                  animation: 'spotlightPulse 1.2s infinite',
                }}
              />
              <span>Retrieving & verifying passages...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Pinpoint Scope Selector Toolbar */}
      <div
        style={{
          padding: '0.45rem 1rem',
          backgroundColor: 'var(--bg-app)',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          fontSize: '0.78rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <Pin size={13} style={{ color: selectedDocId ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Pinpoint:</span>

          {/* Scope Dropdown */}
          <div style={{ position: 'relative' }}>
            <select
              value={selectedDocId || ''}
              onChange={(e) => {
                const val = e.target.value;
                onSelectDoc?.(val || null);
              }}
              style={{
                appearance: 'none',
                padding: '0.25rem 1.6rem 0.25rem 0.65rem',
                borderRadius: '14px',
                border: selectedDocId ? '1px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                backgroundColor: selectedDocId ? 'var(--accent-surface)' : 'var(--bg-surface)',
                color: selectedDocId ? 'var(--accent-primary)' : 'var(--text-secondary)',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                outline: 'none',
                maxWidth: '220px',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              <option value="">🌐 All Documents (Global Search)</option>
              {readyDocs.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  📄 {doc.filename}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              style={{
                position: 'absolute',
                right: '8px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                color: selectedDocId ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
            />
          </div>

          {activePinnedDoc && (
            <button
              type="button"
              onClick={() => onSelectDoc?.(null)}
              title="Clear pinpoint filter and search all documents"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: '0.15rem 0.45rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '0.7rem',
                cursor: 'pointer',
              }}
            >
              <X size={11} />
              <span>Clear</span>
            </button>
          )}
        </div>

        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
          <AtSign size={11} />
          <span>Type @ to pinpoint</span>
        </span>
      </div>

      {/* Chat Input Bar with @ Mention Popover */}
      <div style={{ position: 'relative' }}>
        {/* @ Mention Popover Menu */}
        {showMentionMenu && readyDocs.length > 0 && (
          <div
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '1rem',
              right: '1rem',
              marginBottom: '0.4rem',
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--accent-border)',
              borderRadius: '10px',
              boxShadow: 'var(--shadow-md)',
              maxHeight: '180px',
              overflowY: 'auto',
              zIndex: 50,
              padding: '0.35rem',
            }}
          >
            <div
              style={{
                padding: '0.3rem 0.5rem',
                fontSize: '0.7rem',
                fontWeight: 600,
                color: 'var(--accent-primary)',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                marginBottom: '0.2rem',
              }}
            >
              <Pin size={11} />
              <span>Pinpoint Document Target</span>
            </div>
            {readyDocs
              .filter((doc) => doc.filename.toLowerCase().includes(mentionQuery))
              .map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleSelectMentionDoc(doc)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.45rem 0.6rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: selectedDocId === doc.id ? 'var(--accent-surface)' : 'transparent',
                    color: selectedDocId === doc.id ? 'var(--accent-primary)' : 'var(--text-primary)',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--accent-surface)';
                  }}
                  onMouseLeave={(e) => {
                    if (selectedDocId !== doc.id) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    📄 {doc.filename}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {doc.total_pages} pages
                  </span>
                </button>
              ))}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
          }}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder={
              pinnedDocs.length === 1
                ? `Ask a question pinned to "${pinnedDocs[0].filename}"... (Type @ to pin)`
                : pinnedDocs.length > 1
                ? `Ask a question pinned to ${pinnedDocs.length} documents... (Type @ to pin)`
                : "Ask a question about your documents... (Type @ to pin doc)"
            }
            disabled={isLoading}
            style={{
              flex: 1,
              padding: '0.75rem 1.1rem',
              borderRadius: '10px',
              border: pinnedDocs.length > 0 ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-app)',
              color: 'var(--text-primary)',
              fontSize: '0.9rem',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            title="Send query"
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-inverse)',
              cursor: isLoading || !input.trim() ? 'not-allowed' : 'pointer',
              opacity: isLoading || !input.trim() ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};
