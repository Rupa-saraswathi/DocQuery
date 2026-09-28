import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { apiClient } from '../../api/client';
import type { CitationItem, DocumentItem } from '../../types';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  FileText,
  Sparkles,
} from 'lucide-react';

// Configure PDF.js worker using bundled worker
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  }
}

interface PDFViewerProps {
  document: DocumentItem | null;
  targetCitation: CitationItem | null;
}

export const PDFViewer: React.FC<PDFViewerProps> = ({ document, targetCitation }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.2);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [spotlightActive, setSpotlightActive] = useState<boolean>(false);

  // Load PDF document when active document changes
  useEffect(() => {
    if (!document) {
      setPdfDoc(null);
      setNumPages(0);
      return;
    }

    let isMounted = true;
    const loadPdf = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.get(`/api/documents/${document.id}/file`, {
          responseType: 'arraybuffer',
        });

        const arrayBuffer = response.data;
        const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        
        if (isMounted) {
          setPdfDoc(loadedPdf);
          setNumPages(loadedPdf.numPages);
          setCurrentPage(1);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to render PDF.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPdf();
    return () => { isMounted = false; };
  }, [document?.id]);

  // Handle synchronized page jump & precision spotlight on citation click
  useEffect(() => {
    if (targetCitation && pdfDoc) {
      const targetPage = Math.min(Math.max(1, targetCitation.page_number), numPages);
      setCurrentPage(targetPage);
      setSpotlightActive(true);
      
      const timer = setTimeout(() => {
        setSpotlightActive(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [targetCitation, pdfDoc, numPages]);

  // Render Page on Canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let renderTask: any = null;
    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(currentPage);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        renderTask = page.render(renderContext);
        await renderTask.promise;
      } catch (err: any) {
        if (err.name !== 'RenderingCancelledException') {
          console.error('PDF render error:', err);
        }
      }
    };

    renderPage();
    return () => {
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, currentPage, scale]);

  if (!document) {
    return (
      <div style={{
        flex: 1,
        height: 'calc(100vh - 60px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-muted)',
        padding: '2rem',
        textAlign: 'center',
        userSelect: 'none',
      }}>
        <FileText size={48} style={{ opacity: 0.4, marginBottom: '1rem' }} />
        <h3 className="font-heading" style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
          No Document Selected
        </h3>
        <p style={{ fontSize: '0.85rem' }}>
          Select or upload a PDF from the sidebar to inspect pages alongside the chat.
        </p>
      </div>
    );
  }

  return (
    <div style={{
      flex: 1,
      height: 'calc(100vh - 60px)',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--bg-app)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Viewer Toolbar */}
      <div style={{
        height: '46px',
        borderBottom: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 1rem',
        userSelect: 'none',
        zIndex: 10,
      }}>
        {/* Document Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', overflow: 'hidden', maxWidth: '240px' }}>
          <FileText size={15} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
            {document.filename}
          </span>
        </div>

        {/* Page Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1 || loading}
            title="Previous Page"
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '0.25rem',
              cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
              color: 'var(--text-primary)',
              opacity: currentPage <= 1 ? 0.4 : 1,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <ChevronLeft size={16} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>
              {currentPage}
            </span>
            <span>/</span>
            <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>{numPages || 1}</span>
          </div>

          <button
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={currentPage >= numPages || loading}
            title="Next Page"
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '0.25rem',
              cursor: currentPage >= numPages ? 'not-allowed' : 'pointer',
              color: 'var(--text-primary)',
              opacity: currentPage >= numPages ? 0.4 : 1,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Zoom Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <button
            onClick={() => setScale((s) => Math.max(0.6, s - 0.15))}
            title="Zoom Out"
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '0.25rem',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
            }}
          >
            <ZoomOut size={15} />
          </button>
          <span style={{ fontSize: '0.75rem', fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-muted)', minWidth: '40px', textAlign: 'center' }}>
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2.5, s + 0.15))}
            title="Zoom In"
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '0.25rem',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
            }}
          >
            <ZoomIn size={15} />
          </button>
        </div>
      </div>

      {/* Indexing Status Banner */}
      {document.status === 'processing' && (
        <div style={{
          backgroundColor: 'var(--accent-surface)',
          borderBottom: '1px solid var(--accent-border)',
          padding: '0.35rem 1rem',
          fontSize: '0.75rem',
          color: 'var(--accent-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          zIndex: 9,
        }}>
          <Sparkles size={13} />
          <span>Extracting text & building vector index in background. Document preview is fully interactive.</span>
        </div>
      )}

      {/* Unique Feature: Precision Spotlight Banner */}
      {spotlightActive && targetCitation && (
        <div style={{
          position: 'absolute',
          top: '56px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--spotlight-border)',
          boxShadow: 'var(--shadow-lg)',
          borderRadius: '20px',
          padding: '0.4rem 1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          zIndex: 30,
          animation: 'spotlightPulse 2s infinite ease-in-out',
        }}>
          <Sparkles size={14} style={{ color: 'var(--spotlight-border)' }} />
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Precision Citation Spotlight — Page {targetCitation.page_number}
          </span>
        </div>
      )}

      {/* PDF Canvas Viewport */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          overflow: 'auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          padding: '2rem 1rem',
          backgroundColor: 'var(--bg-app)',
        }}
      >
        {loading && (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Loading PDF pages...
          </div>
        )}

        {error && (
          <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--color-error)', fontSize: '0.85rem' }}>
            {error}
          </div>
        )}

        <div style={{
          position: 'relative',
          display: loading || error ? 'none' : 'inline-block',
          borderRadius: '4px',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border-subtle)',
          backgroundColor: '#ffffff',
        }}>
          <canvas ref={canvasRef} />

          {/* Precision Spotlight Outline on Canvas */}
          {spotlightActive && (
            <div
              className="spotlight-active"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
