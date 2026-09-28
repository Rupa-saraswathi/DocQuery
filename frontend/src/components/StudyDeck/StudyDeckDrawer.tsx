import React, { useState } from 'react';
import type { Flashcard } from '../../types';
import {
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  CheckCircle2,
  Copy,
  Check,
} from 'lucide-react';

interface StudyDeckDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cards: Flashcard[];
  onGenerateMore: () => Promise<void>;
  isLoading: boolean;
}

export const StudyDeckDrawer: React.FC<StudyDeckDrawerProps> = ({
  isOpen,
  onClose,
  cards,
  onGenerateMore,
  isLoading,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentCard = cards[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % cards.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
  };

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportMarkdown = () => {
    const md = cards
      .map(
        (c, idx) =>
          `### Card ${idx + 1}: ${c.topic || 'Concept'}\n**Question:** ${c.front}\n\n**Answer:** ${c.back}\n*(Source: Page ${c.page_number || 'N/A'})*\n\n---`
      )
      .join('\n\n');

    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '1.5rem',
      userSelect: 'none',
    }}>
      <div style={{
        backgroundColor: 'var(--bg-surface)',
        borderRadius: '16px',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-lg)',
        width: '100%',
        maxWidth: '560px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: 'var(--accent-surface)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="font-heading" style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                Active Recall Study Deck
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Auto-synthesized from grounded document citations
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={handleExportMarkdown}
              title="Copy Deck to Markdown"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-app)',
                color: 'var(--text-secondary)',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              {copied ? <Check size={13} style={{ color: 'var(--color-success)' }} /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Export MD'}</span>
            </button>

            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                padding: '4px',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div style={{ padding: '2rem 1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {cards.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                No flashcards generated yet for this session.
              </p>
              <button
                onClick={onGenerateMore}
                disabled={isLoading}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--text-inverse)',
                  fontWeight: 600,
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {isLoading ? 'Synthesizing...' : '⚡ Synthesize Study Cards'}
              </button>
            </div>
          ) : (
            <>
              {/* Card Container with Flip Animation */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                style={{
                  width: '100%',
                  minHeight: '220px',
                  backgroundColor: isFlipped ? 'var(--bg-surface-elevated)' : 'var(--bg-app)',
                  border: `1.5px solid ${isFlipped ? 'var(--accent-border)' : 'var(--border-strong)'}`,
                  borderRadius: '12px',
                  padding: '1.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  position: 'relative',
                  boxShadow: 'var(--shadow-md)',
                  transition: 'all 0.25s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--accent-surface)',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px',
                  }}>
                    {currentCard?.topic || 'Concept'}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {currentCard?.page_number && (
                      <span style={{ fontSize: '0.75rem', fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-muted)' }}>
                        p. {currentCard.page_number}
                      </span>
                    )}
                    <RotateCw size={14} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>

                <div style={{ margin: '1.5rem 0', textAlign: 'center' }}>
                  <p style={{
                    fontSize: isFlipped ? '0.95rem' : '1.1rem',
                    fontWeight: isFlipped ? 400 : 600,
                    color: 'var(--text-primary)',
                    lineHeight: 1.6,
                  }}>
                    {isFlipped ? currentCard?.back : currentCard?.front}
                  </p>
                </div>

                <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {isFlipped ? 'Click card to view prompt' : 'Click card to reveal answer'}
                </div>
              </div>

              {/* Progress & Controls */}
              <div style={{
                marginTop: '1.5rem',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    onClick={handlePrev}
                    style={{
                      background: 'none',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      cursor: 'pointer',
                      color: 'var(--text-primary)',
                      display: 'flex',
                    }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span style={{ fontSize: '0.85rem', fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-secondary)' }}>
                    {currentIndex + 1} / {cards.length}
                  </span>
                  <button
                    onClick={handleNext}
                    style={{
                      background: 'none',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '8px',
                      padding: '0.5rem',
                      cursor: 'pointer',
                      color: 'var(--text-primary)',
                      display: 'flex',
                    }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                <button
                  onClick={() => currentCard && toggleMastered(currentCard.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: currentCard && masteredIds.has(currentCard.id) ? 'var(--color-success-surface)' : 'var(--bg-app)',
                    color: currentCard && masteredIds.has(currentCard.id) ? 'var(--color-success)' : 'var(--text-secondary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle2 size={16} />
                  <span>{currentCard && masteredIds.has(currentCard.id) ? 'Mastered' : 'Mark Mastered'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
