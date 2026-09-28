import React, { useState, useEffect } from 'react';
import { UploadCloud, FileText, Cpu, Database, Loader2 } from 'lucide-react';

interface IngestionProgressProps {
  filename: string;
  onComplete?: () => void;
}

export const IngestionProgress: React.FC<IngestionProgressProps> = ({ filename }) => {
  const [stage, setStage] = useState<number>(0);
  const [progress, setProgress] = useState<number>(15);

  const stages = [
    { title: 'Uploading PDF Stream', icon: UploadCloud, desc: 'Writing file to secure local disk...' },
    { title: 'Linearizing & Parsing Pages', icon: FileText, desc: 'Extracting clean text with PyMuPDF...' },
    { title: 'Generating Vector Embeddings', icon: Cpu, desc: 'MiniLM-L6-v2 384d semantic vectors...' },
    { title: 'Indexing into Qdrant Engine', icon: Database, desc: 'Building multi-tenant HNSW payload...' },
  ];

  useEffect(() => {
    // Stage 0 -> 1 after 600ms
    const t1 = setTimeout(() => {
      setStage(1);
      setProgress(40);
    }, 800);

    // Stage 1 -> 2 after 1800ms
    const t2 = setTimeout(() => {
      setStage(2);
      setProgress(75);
    }, 2000);

    // Stage 2 -> 3 after 3200ms
    const t3 = setTimeout(() => {
      setStage(3);
      setProgress(95);
    }, 3400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const CurrentIcon = stages[stage]?.icon || Loader2;

  return (
    <div
      style={{
        margin: '0.5rem 0',
        padding: '0.85rem 0.9rem',
        borderRadius: '10px',
        backgroundColor: 'var(--accent-surface)',
        border: '1px solid var(--accent-border)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      {/* File & Title Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', overflow: 'hidden' }}>
          <Loader2
            size={15}
            style={{
              color: 'var(--accent-primary)',
              animation: 'spin 1.2s linear infinite',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              textOverflow: 'ellipsis',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {filename}
          </span>
        </div>
        <span
          style={{
            fontSize: '0.72rem',
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 700,
            color: 'var(--accent-primary)',
          }}
        >
          {progress}%
        </span>
      </div>

      {/* Progress Bar with Glow */}
      <div
        style={{
          height: '4px',
          width: '100%',
          backgroundColor: 'var(--border-subtle)',
          borderRadius: '4px',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            backgroundColor: 'var(--accent-primary)',
            borderRadius: '4px',
            transition: 'width 0.4s ease',
            boxShadow: '0 0 8px var(--glow-citation)',
          }}
        />
      </div>

      {/* Step Status Text */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem' }}>
        <CurrentIcon size={13} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
        <span style={{ color: 'var(--text-secondary)', fontWeight: 500, lineHeight: 1.2 }}>
          {stages[stage]?.desc}
        </span>
      </div>
    </div>
  );
};
