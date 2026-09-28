import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar/Navbar';
import { Sidebar } from './components/Sidebar/Sidebar';
import { ChatPanel } from './components/Chat/ChatPanel';
import { PDFViewer } from './components/PDFViewer/PDFViewer';
import { AuthModal } from './components/Auth/AuthModal';
import { SettingsModal } from './components/Settings/SettingsModal';
import { StudyDeckDrawer } from './components/StudyDeck/StudyDeckDrawer';
import { LandingPage } from './components/Landing/LandingPage';
import { apiClient } from './api/client';
import type {
  DocumentItem,
  ChatSession,
  ChatMessage,
  CitationItem,
  Flashcard,
  StudyDeck,
  ChatQueryResponse,
} from './types';
import './styles/theme.css';

const MainContent: React.FC = () => {
  const { isAuthenticated, demoLogin } = useAuth();

  // Navigation state: 'landing' or 'workspace'
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [pinnedDocIds, setPinnedDocIds] = useState<string[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [targetCitation, setTargetCitation] = useState<CitationItem | null>(null);

  // Study Deck state
  const [isStudyDeckOpen, setIsStudyDeckOpen] = useState<boolean>(false);
  const [studyCards, setStudyCards] = useState<Flashcard[]>([]);
  const [isDeckLoading, setIsDeckLoading] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);

  const handleTogglePinDoc = (docId: string) => {
    setPinnedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleClearPinnedDocs = () => {
    setPinnedDocIds([]);
  };

  // When user becomes authenticated, switch to workspace
  useEffect(() => {
    if (isAuthenticated) {
      setView('workspace');
      loadDocuments();
      loadSessions();
    } else {
      setDocuments([]);
      setSessions([]);
      setMessages([]);
      setActiveSessionId(null);
      setSelectedDocId(null);
      setPinnedDocIds([]);
    }
  }, [isAuthenticated]);

  // Load Chat History when active session changes
  useEffect(() => {
    if (activeSessionId && isAuthenticated) {
      loadSessionHistory(activeSessionId);
    }
  }, [activeSessionId, isAuthenticated]);

  const loadDocuments = async () => {
    try {
      const res = await apiClient.get<DocumentItem[]>('/api/documents');
      setDocuments(res.data);
      if (res.data.length > 0 && !selectedDocId) {
        const readyDoc = res.data.find(d => d.status === 'ready') || res.data[0];
        if (readyDoc) setSelectedDocId(readyDoc.id);
      }
    } catch (err) {
      console.error('Failed to load documents:', err);
    }
  };

  const loadSessions = async () => {
    try {
      const res = await apiClient.get<ChatSession[]>('/api/chat/sessions');
      setSessions(res.data);
      if (res.data.length > 0 && !activeSessionId) {
        setActiveSessionId(res.data[0].id);
      } else if (res.data.length === 0) {
        handleCreateSession();
      }
    } catch (err) {
      console.error('Failed to load sessions:', err);
    }
  };

  const loadSessionHistory = async (sessionId: string) => {
    try {
      const res = await apiClient.get<ChatMessage[]>(`/api/chat/sessions/${sessionId}/history`);
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  const handleCreateSession = async () => {
    try {
      const res = await apiClient.post<ChatSession>('/api/chat/sessions', {
        title: 'New Study Session',
        document_id: selectedDocId,
      });
      setSessions((prev) => [res.data, ...prev]);
      setActiveSessionId(res.data.id);
      setMessages([]);
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await apiClient.delete(`/api/chat/sessions/${sessionId}`);
      const updated = sessions.filter((s) => s.id !== sessionId);
      setSessions(updated);
      if (activeSessionId === sessionId) {
        if (updated.length > 0) {
          setActiveSessionId(updated[0].id);
        } else {
          setActiveSessionId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  const handleUploadDocument = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiClient.post<{
        document_id: string;
        filename: string;
        status: string;
        message: string;
      }>('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      await loadDocuments();

      if (res.data?.document_id) {
        setSelectedDocId(res.data.document_id);
      }

      const interval = setInterval(async () => {
        const docRes = await apiClient.get<DocumentItem[]>('/api/documents');
        setDocuments(docRes.data);
        const processing = docRes.data.some((d) => d.status === 'processing');
        if (!processing) clearInterval(interval);
      }, 2000);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to upload document.');
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await apiClient.delete(`/api/documents/${docId}`);
      if (selectedDocId === docId) setSelectedDocId(null);
      setPinnedDocIds((prev) => prev.filter((id) => id !== docId));
      await loadDocuments();
    } catch (err: any) {
      console.error('Failed to delete document:', err);
    }
  };

  const handleSendMessage = async (question: string, targetDocIdOverride?: string | null) => {
    if (!activeSessionId) {
      await handleCreateSession();
    }

    const currentSessionId = activeSessionId || sessions[0]?.id;
    if (!currentSessionId) return;

    const effectiveDocId = targetDocIdOverride !== undefined ? targetDocIdOverride : selectedDocId;
    const activeDocIds = pinnedDocIds.length > 0 ? pinnedDocIds : (effectiveDocId ? [effectiveDocId] : []);

    const tempUserMsg: ChatMessage = {
      id: `temp_${Date.now()}`,
      session_id: currentSessionId,
      role: 'user',
      content: question,
      citations: [],
      has_refusal: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsChatLoading(true);

    try {
      const res = await apiClient.post<ChatQueryResponse>(
        `/api/chat/sessions/${currentSessionId}/query`,
        {
          question,
          document_id: effectiveDocId,
          document_ids: activeDocIds,
          top_k: 5,
        }
      );

      const asstMsg: ChatMessage = {
        id: res.data.message_id,
        session_id: res.data.session_id,
        role: 'assistant',
        content: res.data.answer,
        citations: res.data.citations,
        has_refusal: res.data.has_refusal,
        latency_ms: res.data.latency_ms,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, asstMsg]);
      loadSessions();
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        session_id: currentSessionId,
        role: 'assistant',
        content: `Error: ${err.response?.data?.detail || err.message || 'Failed to get answer.'}`,
        citations: [],
        has_refusal: false,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleCitationClick = (citation: CitationItem) => {
    if (citation.document_id && citation.document_id !== selectedDocId) {
      setSelectedDocId(citation.document_id);
    }
    setTargetCitation(citation);
  };

  const handleOpenStudyDeck = async () => {
    setIsStudyDeckOpen(true);
    if (studyCards.length === 0 && activeSessionId) {
      await handleGenerateStudyDeck();
    }
  };

  const handleGenerateStudyDeck = async () => {
    if (!activeSessionId) return;
    setIsDeckLoading(true);
    try {
      const res = await apiClient.post<StudyDeck>(
        `/api/chat/sessions/${activeSessionId}/generate-study-deck`,
        {
          document_id: selectedDocId,
        }
      );
      setStudyCards(res.data.cards);
    } catch (err) {
      console.error('Failed to generate study deck:', err);
    } finally {
      setIsDeckLoading(false);
    }
  };

  const handleDemoLoginAction = async () => {
    try {
      await demoLogin();
      setView('workspace');
    } catch (err) {
      console.error('Demo login error:', err);
    }
  };

  const activeDoc = documents.find((d) => d.id === selectedDocId) || null;

  return (
    <>
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {view === 'landing' ? (
        <LandingPage
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onDemoLogin={handleDemoLoginAction}
          onLaunchWorkspace={() => setView('workspace')}
          isAuthenticated={isAuthenticated}
        />
      ) : (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-app)' }}>
          <Navbar
            documents={documents}
            selectedDocId={selectedDocId}
            onSelectDoc={setSelectedDocId}
            onOpenStudyDeck={handleOpenStudyDeck}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onGoHome={() => setView('landing')}
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          />

          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <Sidebar
              documents={documents}
              sessions={sessions}
              activeSessionId={activeSessionId}
              onSelectSession={setActiveSessionId}
              onCreateSession={handleCreateSession}
              onDeleteSession={handleDeleteSession}
              onUploadDocument={handleUploadDocument}
              onDeleteDocument={handleDeleteDocument}
              selectedDocId={selectedDocId}
              onSelectDoc={setSelectedDocId}
              pinnedDocIds={pinnedDocIds}
              onTogglePinDoc={handleTogglePinDoc}
              isOpen={isSidebarOpen}
            />

            <ChatPanel
              messages={messages}
              isLoading={isChatLoading}
              onSendMessage={handleSendMessage}
              onCitationClick={handleCitationClick}
              documentCount={documents.length}
              documents={documents}
              selectedDocId={selectedDocId}
              onSelectDoc={setSelectedDocId}
              pinnedDocIds={pinnedDocIds}
              onTogglePinDoc={handleTogglePinDoc}
              onClearPinnedDocs={handleClearPinnedDocs}
            />

            <PDFViewer
              document={activeDoc}
              targetCitation={targetCitation}
            />
          </div>

          <StudyDeckDrawer
            isOpen={isStudyDeckOpen}
            onClose={() => setIsStudyDeckOpen(false)}
            cards={studyCards}
            onGenerateMore={handleGenerateStudyDeck}
            isLoading={isDeckLoading}
          />
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
