import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import {
  FileText,
  Sparkles,
  ShieldCheck,
  Zap,
  Bookmark,
  ArrowRight,
  Sun,
  Moon,
  Layers,
  Lock,
  UploadCloud,
  MessageSquare,
  Eye,
} from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: () => void;
  onDemoLogin: () => void;
  onLaunchWorkspace: () => void;
  isAuthenticated: boolean;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuth,
  onDemoLogin,
  onLaunchWorkspace,
  isAuthenticated,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-app)',
      color: 'var(--text-primary)',
      overflowX: 'hidden',
    }}>
      {/* 1. Header Navigation */}
      <nav style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        backdropFilter: 'blur(12px)',
        padding: '0.85rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-inverse)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <FileText size={20} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span className="font-heading" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              DocQuery
            </span>
            <span style={{ fontSize: '0.675rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '4px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', border: '1px solid var(--accent-border)' }}>
              RAG
            </span>
          </div>
        </div>

        {/* Center Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <a href="#how-it-works" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>How It Works</a>
          <a href="#features" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>Features</a>
          <a href="#comparison" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>Why DocQuery</a>
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            onClick={toggleTheme}
            title="Toggle theme"
            style={{
              background: 'none',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0.45rem',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {isAuthenticated ? (
            <button
              onClick={onLaunchWorkspace}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 1.15rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <span>Open Workspace</span>
              <ArrowRight size={16} />
            </button>
          ) : (
            <>
              <button
                onClick={onOpenAuth}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  padding: '0.5rem 0.75rem',
                }}
              >
                Sign In
              </button>

              <button
                onClick={onDemoLogin}
                title="Explore DocQuery with 1-Click without creating an account"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 1.1rem',
                  borderRadius: '8px',
                  border: '1px solid var(--accent-border)',
                  backgroundColor: 'var(--accent-surface)',
                  color: 'var(--accent-primary)',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <Zap size={16} />
                <span>⚡ Live Demo</span>
              </button>
            </>
          )}
        </div>
      </nav>

      {/* 2. Hero Section */}
      <section style={{
        padding: '5rem 2rem 4rem 2rem',
        maxWidth: '1200px',
        margin: '0 auto',
        textAlign: 'center',
      }}>
        {/* Pill Announcement */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.35rem 0.85rem',
          borderRadius: '9999px',
          backgroundColor: 'var(--accent-surface)',
          border: '1px solid var(--accent-border)',
          color: 'var(--accent-primary)',
          fontSize: '0.8rem',
          fontWeight: 600,
          marginBottom: '1.5rem',
        }}>
          <Sparkles size={14} />
          <span>Next-Gen RAG Study & Research Assistant</span>
        </div>

        {/* Headline */}
        <h1 className="font-heading" style={{
          fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
          lineHeight: 1.15,
          color: 'var(--text-primary)',
          maxWidth: '900px',
          margin: '0 auto 1.5rem auto',
        }}>
          Ask your documents anything — and{' '}
          <span className="gradient-text">know exactly</span> where the answer came from.
        </h1>

        {/* Subtitle */}
        <p style={{
          fontSize: '1.15rem',
          color: 'var(--text-secondary)',
          maxWidth: '680px',
          margin: '0 auto 2.5rem auto',
          lineHeight: 1.6,
        }}>
          DocQuery eliminates AI hallucinations with <strong>100% evidence grounding</strong>, verified page citations, and interactive canvas spotlights.
        </p>

        {/* CTA Buttons */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '3.5rem',
        }}>
          <button
            onClick={onDemoLogin}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.85rem 1.8rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-inverse)',
              fontWeight: 600,
              fontSize: '1rem',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-md)',
              transition: 'all 0.2s ease',
            }}
          >
            <Zap size={18} />
            <span>⚡ Try 1-Click Live Demo</span>
          </button>

          <button
            onClick={onOpenAuth}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.85rem 1.8rem',
              borderRadius: '10px',
              border: '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: '1rem',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <span>Create Free Account</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Interactive Workspace Mockup Preview */}
        <div style={{
          maxWidth: '1020px',
          margin: '0 auto',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          textAlign: 'left',
        }}>
          {/* Mock Browser Header */}
          <div style={{
            height: '38px',
            backgroundColor: 'var(--bg-sidebar)',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 1rem',
            gap: '0.5rem',
          }}>
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ff5f56' }} />
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ffbd2e' }} />
            <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#27c93f' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '1rem', fontFamily: 'JetBrains Mono, monospace' }}>
              https://docquery.app/workspace — Active: Machine_Learning_Textbook.pdf
            </span>
          </div>

          {/* Split Screen Content */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', minHeight: '340px' }}>
            {/* Left: Chat Side */}
            <div style={{ padding: '1.5rem', borderRight: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
              <div style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                padding: '0.65rem 1rem',
                borderRadius: '12px 12px 2px 12px',
                maxWidth: '85%',
                marginLeft: 'auto',
                fontSize: '0.85rem',
                marginBottom: '1rem',
              }}>
                Explain the difference between bagging and boosting with page citations.
              </div>

              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                padding: '0.85rem 1rem',
                borderRadius: '12px 12px 12px 2px',
                maxWidth: '92%',
                fontSize: '0.85rem',
                lineHeight: 1.5,
              }}>
                <p style={{ marginBottom: '0.5rem' }}>
                  <strong>Bagging</strong> trains multiple base estimators in parallel to reduce variance (p. 142). In contrast, <strong>boosting</strong> trains estimators sequentially, assigning higher weights to previously misclassified samples (p. 149).
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Sources:</span>
                  <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: 'var(--citation-badge-bg)', color: 'var(--citation-badge-text)', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'JetBrains Mono' }}>
                    p. 142 ↗
                  </span>
                  <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: 'var(--accent-primary)', color: 'white', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'JetBrains Mono', boxShadow: 'var(--shadow-glow)' }}>
                    ⚡ p. 149 (Spotlight)
                  </span>
                </div>
              </div>
            </div>

            {/* Right: PDF Viewer Canvas Preview */}
            <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-app)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
              <div style={{
                backgroundColor: 'white',
                color: '#111827',
                padding: '1.25rem',
                borderRadius: '8px',
                boxShadow: 'var(--shadow-md)',
                width: '100%',
                maxWidth: '360px',
                fontSize: '0.75rem',
                position: 'relative',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280', fontSize: '0.65rem', marginBottom: '0.5rem' }}>
                  <span>Chapter 7: Ensemble Methods</span>
                  <span>Page 149</span>
                </div>
                <p style={{ color: '#4b5563', lineHeight: 1.4, marginBottom: '0.5rem' }}>
                  ...decision trees are often sensitive to data variations. To mitigate this:
                </p>
                {/* Glowing Spotlight Highlight */}
                <div style={{
                  backgroundColor: 'hsla(45, 100%, 55%, 0.25)',
                  border: '1.5px solid hsl(45, 100%, 50%)',
                  borderRadius: '4px',
                  padding: '0.4rem',
                  fontWeight: 600,
                  color: '#111827',
                  marginBottom: '0.5rem',
                  animation: 'spotlightPulse 2s infinite ease-in-out',
                }}>
                  "Boosting builds models sequentially, where each successor model focuses on correcting the residuals of previous learners..."
                </div>
                <p style={{ color: '#9ca3af', fontSize: '0.65rem' }}>
                  7.3 AdaBoost and Gradient Boosted Formulations
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works (3-Step Flow) */}
      <section id="how-it-works" style={{
        padding: '5rem 2rem',
        backgroundColor: 'var(--bg-surface)',
        borderTop: '1px solid var(--border-subtle)',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 className="font-heading" style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>
              How DocQuery Works
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
              Three simple steps from unstructured documents to verified mastery.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
          }}>
            {/* Step 1 */}
            <div style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '16px',
              padding: '2rem',
              position: 'relative',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{
                position: 'absolute',
                top: '-14px',
                left: '24px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                fontWeight: 800,
                fontSize: '0.8rem',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                1
              </div>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', marginTop: '0.5rem' }}>
                <UploadCloud size={24} />
              </div>
              <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                Upload & Semantic Indexing
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Drop in your textbooks, lecture slides, or technical PDFs. PyMuPDF extracts text page-by-page and indexes chunks into a dedicated Qdrant vector store.
              </p>
            </div>

            {/* Step 2 */}
            <div style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '16px',
              padding: '2rem',
              position: 'relative',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{
                position: 'absolute',
                top: '-14px',
                left: '24px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                fontWeight: 800,
                fontSize: '0.8rem',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                2
              </div>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', marginTop: '0.5rem' }}>
                <MessageSquare size={24} />
              </div>
              <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                Ask & Grounded Synthesis
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Ask in plain English. DocQuery validates the similarity threshold (&ge; 0.38) to prevent hallucinations, then generates concise answers citing source pages.
              </p>
            </div>

            {/* Step 3 */}
            <div style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '16px',
              padding: '2rem',
              position: 'relative',
              boxShadow: 'var(--shadow-sm)',
            }}>
              <div style={{
                position: 'absolute',
                top: '-14px',
                left: '24px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                fontWeight: 800,
                fontSize: '0.8rem',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                3
              </div>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', marginTop: '0.5rem' }}>
                <Eye size={24} />
              </div>
              <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                Verify & Active Recall Study
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Click citation tags to illuminate the exact passage on the PDF canvas, or open the AI Study Deck to generate active recall flashcards for exam cramming.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Comparison Table */}
      <section id="comparison" style={{
        padding: '5rem 2rem',
        maxWidth: '1100px',
        margin: '0 auto',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h2 className="font-heading" style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>
            The Speed vs. Trust Dilemma — Solved
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
            Why DocQuery outperforms standard Ctrl+F search and generic public AI chatbots.
          </p>
        </div>

        <div style={{
          overflowX: 'auto',
          borderRadius: '12px',
          border: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-sidebar)', borderBottom: '1px solid var(--border-subtle)' }}>
                <th style={{ padding: '1rem 1.25rem', fontWeight: 600 }}>Capability</th>
                <th style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Manual Skimming (Ctrl+F)</th>
                <th style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--text-secondary)' }}>General AI (ChatGPT/Claude)</th>
                <th style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-surface)' }}>DocQuery</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 500 }}>Private Document Indexing</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-success)' }}>🟢 Full Private Files</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ No Private Indexing</td>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--color-success)', backgroundColor: 'var(--accent-surface)' }}>🟢 Isolated Vector Store</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 500 }}>Natural Language Synthesizing</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ Zero Synthesis</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-success)' }}>🟢 Natural Conversation</td>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--color-success)', backgroundColor: 'var(--accent-surface)' }}>🟢 Grounded Synthesis</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 500 }}>Click-to-Verify Page Citations</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ Manual scrolling</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ Zero citations / Fake pages</td>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--color-success)', backgroundColor: 'var(--accent-surface)' }}>🟢 Synchronized PDF.js Jump</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 500 }}>Anti-Hallucination Gating</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)' }}>— N/A</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ Confident Hallucinations</td>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--color-success)', backgroundColor: 'var(--accent-surface)' }}>🟢 Cosine Threshold (≥ 0.38) Refusal</td>
              </tr>
              <tr>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 500 }}>Precision Canvas Spotlight</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ None</td>
                <td style={{ padding: '1rem 1.25rem', color: 'var(--color-error)' }}>❌ None</td>
                <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--color-success)', backgroundColor: 'var(--accent-surface)' }}>🟢 Glowing Passage Overlay</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Features Grid */}
      <section id="features" style={{ padding: '5rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h2 className="font-heading" style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>
            Engineered for Precision & Recall
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto' }}>
            Every component is purpose-built to deliver fast, trustworthy answers.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem',
        }}>
          {/* Card 1 */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <ShieldCheck size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              100% Fact Grounding & Refusal
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              DocQuery checks retrieval confidence before prompting the LLM. If the cosine similarity score is below 0.38, it explicitly declines to answer rather than guessing.
            </p>
          </div>

          {/* Card 2 */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Bookmark size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              Click-to-Verify Page Citations
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Every response embeds interactive citation badges. Clicking any badge synchronizes the PDF.js viewport directly to the source page.
            </p>
          </div>

          {/* Card 3 */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Sparkles size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              Precision Passage Spotlight
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Jump to the page and immediately see the exact paragraph illuminated with an animated, glowing bounding box. Zero skimming required.
            </p>
          </div>

          {/* Card 4 */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Zap size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              AI Study Deck Synthesizer
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Turn verified document citations into active recall flashcards with one click. Test your knowledge in the Cram Mode drawer and export to Markdown or Anki.
            </p>
          </div>

          {/* Card 5 */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Lock size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              Multi-Tenant Data Isolation
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Argon2 password hashing, stateless JWT Bearer tokens, and strictly enforced <code>user_id</code> vector payload filtering guarantee total privacy.
            </p>
          </div>

          {/* Card 6 */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '14px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'var(--accent-surface)', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Layers size={22} />
            </div>
            <h3 className="font-heading" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              Local Vector Search & Fast Indexing
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Powered by local <code>all-MiniLM-L6-v2</code> embeddings and Qdrant HNSW indexing for sub-second search without expensive third-party embedding charges.
            </p>
          </div>
        </div>
      </section>

      {/* 6. Footer */}
      <footer style={{
        padding: '3rem 2rem',
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
        textAlign: 'center',
        fontSize: '0.875rem',
        color: 'var(--text-secondary)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <FileText size={18} style={{ color: 'var(--accent-primary)' }} />
          <span className="font-heading" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>DocQuery</span>
          <span>— Grounded Document Q&A Assistant</span>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          © 2026 DocQuery Technologies. All rights reserved. Designed for speed, trust, and active recall.
        </p>
      </footer>
    </div>
  );
};
