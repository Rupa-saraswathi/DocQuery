import React, { useRef, useState } from 'react';
import type { DocumentItem, ChatSession } from '../../types';
import { IngestionProgress } from './IngestionProgress';
import {
  FileText,
  Plus,
  Trash2,
  UploadCloud,
  MessageSquare,
  Clock,
  AlertCircle,
  Pin,
} from 'lucide-react';

interface SidebarProps {
  documents: DocumentItem[];
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (id: string) => void;
  onUploadDocument: (file: File) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
  selectedDocId: string | null;
  onSelectDoc: (id: string | null) => void;
  pinnedDocIds?: string[];
  onTogglePinDoc?: (id: string) => void;
  isOpen?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  documents,
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onUploadDocument,
  onDeleteDocument,
  selectedDocId,
  onSelectDoc,
  pinnedDocIds = [],
  onTogglePinDoc,
  isOpen = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingFilename, setUploadingFilename] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      setUploadingFilename(file.name);
      try {
        await onUploadDocument(file);
      } finally {
        setIsUploading(false);
        setUploadingFilename('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.toLowerCase().endsWith('.pdf')) {
      setIsUploading(true);
      setUploadingFilename(file.name);
      try {
        await onUploadDocument(file);
      } finally {
        setIsUploading(false);
        setUploadingFilename('');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <aside style={{
      width: '280px',
      minWidth: '280px',
      height: 'calc(100vh - 60px)',
      backgroundColor: 'var(--bg-sidebar)',
      borderRight: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
      userSelect: 'none',
      transition: 'width 0.2s ease',
    }}>
      {/* Upload Zone */}
      <div style={{ padding: '1rem' }}>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf"
          style={{ display: 'none' }}
        />
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          style={{
            border: `1.5px dashed ${dragOver ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
            borderRadius: '10px',
            padding: '1rem 0.75rem',
            textAlign: 'center',
            backgroundColor: dragOver ? 'var(--accent-surface)' : 'var(--bg-app)',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <UploadCloud size={24} style={{ color: isUploading ? 'var(--accent-primary)' : 'var(--text-secondary)', marginBottom: '0.25rem' }} />
          <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {isUploading ? 'Uploading & Indexing...' : 'Upload PDF Document'}
          </p>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            Drag & drop or click to browse
          </p>
        </div>

        {/* Real-time Ingestion Progress Animation */}
        {isUploading && (
          <IngestionProgress filename={uploadingFilename || 'Processing PDF...'} />
        )}
      </div>

      {/* Documents Section */}
      <div style={{ padding: '0 1rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Documents ({documents.length})
          </span>
          {pinnedDocIds.length > 0 && (
            <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-surface)', padding: '0.15rem 0.45rem', borderRadius: '10px' }}>
              📌 {pinnedDocIds.length} Pinned
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '220px', overflowY: 'auto' }}>
          {documents.length === 0 ? (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>No documents uploaded yet.</p>
          ) : (
            documents.map((doc) => {
              const isSelected = selectedDocId === doc.id;
              const isPinned = pinnedDocIds.includes(doc.id);
              return (
                <div
                  key={doc.id}
                  onClick={() => onSelectDoc(isSelected ? null : doc.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.6rem',
                    borderRadius: '8px',
                    backgroundColor: isPinned ? 'var(--accent-surface)' : isSelected ? 'var(--bg-surface)' : 'var(--bg-surface)',
                    border: `1px solid ${isPinned ? 'var(--accent-primary)' : isSelected ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                    <FileText size={16} style={{ color: isPinned || isSelected ? 'var(--accent-primary)' : 'var(--text-secondary)', flexShrink: 0 }} />
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <p style={{ fontSize: '0.8rem', fontWeight: isPinned ? 600 : 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {doc.filename}
                      </p>
                      <span style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>
                        {doc.total_pages > 0 ? `${doc.total_pages} pages` : doc.status}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    {doc.status === 'processing' && <Clock size={13} style={{ color: 'var(--color-warning)' }} />}
                    {doc.status === 'ready' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinDoc?.(doc.id);
                        }}
                        title={isPinned ? "Unpin document from chat" : "Pin document to chat"}
                        style={{
                          background: isPinned ? 'var(--accent-primary)' : 'none',
                          border: isPinned ? 'none' : '1px solid var(--border-subtle)',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          color: isPinned ? 'var(--text-inverse)' : 'var(--text-muted)',
                          padding: '3px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Pin size={12} style={{ transform: isPinned ? 'rotate(-45deg)' : 'none', transition: 'transform 0.15s ease' }} />
                      </button>
                    )}
                    {doc.status === 'failed' && <AlertCircle size={13} style={{ color: 'var(--color-error)' }} />}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDocument(doc.id);
                      }}
                      title="Delete document and vector embeddings"
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-muted)',
                        padding: '2px',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '0 1rem 1rem 1rem' }} />

      {/* Chat Sessions Section */}
      <div style={{ padding: '0 1rem', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Chat Sessions
          </span>
          <button
            onClick={onCreateSession}
            title="Start new study session"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.2rem',
              padding: '0.25rem 0.5rem',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent-primary)',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Plus size={13} />
            <span>New</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', overflowY: 'auto', flex: 1 }}>
          {sessions.length === 0 ? (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>No chat sessions yet.</p>
          ) : (
            sessions.map((s) => {
              const isActive = activeSessionId === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => onSelectSession(s.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.55rem 0.65rem',
                    borderRadius: '8px',
                    backgroundColor: isActive ? 'var(--accent-surface)' : 'transparent',
                    border: `1px solid ${isActive ? 'var(--accent-border)' : 'transparent'}`,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                    <MessageSquare size={15} style={{ color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.825rem', fontWeight: isActive ? 600 : 400, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.title}
                    </span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(s.id);
                    }}
                    title="Delete session"
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      padding: '2px',
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
};
