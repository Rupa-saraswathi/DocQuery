import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import type { DocumentItem } from '../../types';
import {
  FileText,
  Sun,
  Moon,
  LogOut,
  Sparkles,
  ChevronDown,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Cpu,
} from 'lucide-react';

interface NavbarProps {
  documents: DocumentItem[];
  selectedDocId: string | null;
  onSelectDoc: (id: string | null) => void;
  onOpenStudyDeck: () => void;
  onOpenSettings?: () => void;
  onGoHome: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  documents,
  selectedDocId,
  onSelectDoc,
  onOpenStudyDeck,
  onOpenSettings,
  onGoHome,
  isSidebarOpen = true,
  onToggleSidebar,
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header style={{
      height: '60px',
      borderBottom: '1px solid var(--border-subtle)',
      backgroundColor: 'var(--bg-surface)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 1.25rem',
      userSelect: 'none',
      zIndex: 50,
    }}>
      {/* Brand & Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            title={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '0.35rem',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: '0.2rem',
            }}
          >
            {isSidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
        )}
        <button
          onClick={onGoHome}
          title="Back to Landing Page"
          style={{
            background: 'none',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-inverse)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <FileText size={18} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
            <span className="font-heading" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              DocQuery
            </span>
            <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', border: '1px solid var(--accent-border)' }}>
              RAG
            </span>
          </div>
        </button>

        <button
          onClick={onGoHome}
          title="Return to Product Home"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem',
            background: 'none',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            padding: '0.3rem 0.6rem',
            color: 'var(--text-secondary)',
            fontSize: '0.75rem',
            fontWeight: 500,
            cursor: 'pointer',
            marginLeft: '0.5rem',
          }}
        >
          <Home size={13} />
          <span>Home</span>
        </button>
      </div>

      {/* Center: Active Document Selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>Target Doc:</span>
        <div style={{ position: 'relative' }}>
          <select
            value={selectedDocId || ''}
            onChange={(e) => onSelectDoc(e.target.value ? e.target.value : null)}
            style={{
              appearance: 'none',
              backgroundColor: 'var(--bg-app)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              borderRadius: '8px',
              padding: '0.4rem 2rem 0.4rem 0.75rem',
              fontSize: '0.825rem',
              fontWeight: 500,
              cursor: 'pointer',
              maxWidth: '260px',
              textOverflow: 'ellipsis',
              outline: 'none',
            }}
          >
            <option value="">All Uploaded Documents</option>
            {documents.filter(d => d.status === 'ready' || d.status === 'processing').map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.filename} {doc.total_pages > 0 ? `(${doc.total_pages} pages)` : `(${doc.status})`}
              </option>
            ))}
          </select>
          <ChevronDown size={14} style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
        </div>

        {/* Unique Feature Trigger */}
        <button
          onClick={onOpenStudyDeck}
          title="Synthesize flashcards & active recall deck from citations"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.4rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--accent-border)',
            backgroundColor: 'var(--accent-surface)',
            color: 'var(--accent-primary)',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)',
            marginLeft: '0.5rem',
          }}
        >
          <Sparkles size={14} />
          <span>Study Deck</span>
        </button>
      </div>

      {/* Right: Settings, Theme Toggle & User Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        {/* BYOK Settings Button */}
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            title="Configure AI API Keys (Gemini, Grok, Custom)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0.4rem 0.65rem',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              fontSize: '0.78rem',
              fontWeight: 500,
            }}
          >
            <Cpu size={14} style={{ color: 'var(--accent-primary)' }} />
            <span>AI Keys</span>
          </button>
        )}

        {/* Dark/Light Mode Switch */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          style={{
            background: 'none',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '0.45rem',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* User Info & Logout */}
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-surface)',
              color: 'var(--accent-primary)',
              border: '1px solid var(--accent-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}>
              {(user.full_name || user.email)[0].toUpperCase()}
            </div>
            <button
              onClick={logout}
              title="Sign out of DocQuery"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                padding: '0.2rem',
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

