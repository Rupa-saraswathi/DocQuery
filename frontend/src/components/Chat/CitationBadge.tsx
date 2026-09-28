import React from 'react';
import type { CitationItem } from '../../types';
import { ExternalLink, Bookmark } from 'lucide-react';

interface CitationBadgeProps {
  citation: CitationItem;
  onClick: (citation: CitationItem) => void;
}

export const CitationBadge: React.FC<CitationBadgeProps> = ({ citation, onClick }) => {
  return (
    <button
      onClick={() => onClick(citation)}
      title={`Jump to Page ${citation.page_number} in ${citation.document_name} (${Math.round(citation.similarity_score * 100)}% match)`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: '0.25rem 0.55rem',
        borderRadius: '6px',
        backgroundColor: 'var(--citation-badge-bg)',
        color: 'var(--citation-badge-text)',
        border: '1px solid var(--citation-badge-border)',
        fontSize: '0.75rem',
        fontWeight: 600,
        fontFamily: 'JetBrains Mono, monospace',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        boxShadow: 'var(--shadow-sm)',
        marginRight: '0.4rem',
        marginBottom: '0.4rem',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-1px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-glow)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
      }}
    >
      <Bookmark size={12} />
      <span>p. {citation.page_number}</span>
      <ExternalLink size={11} style={{ opacity: 0.8 }} />
    </button>
  );
};
