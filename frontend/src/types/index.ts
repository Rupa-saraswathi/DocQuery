export interface User {
  id: string;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DocumentItem {
  id: string;
  user_id: string;
  filename: string;
  original_filename: string;
  file_size_bytes: number;
  mime_type: string;
  total_pages: number;
  total_chunks: number;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  error_message?: string;
  created_at: string;
  updated_at: string;
}

export interface CitationItem {
  chunk_id: string;
  document_id: string;
  document_name: string;
  page_number: number;
  similarity_score: number;
  snippet: string;
  highlight_text?: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations: CitationItem[];
  has_refusal: boolean;
  latency_ms?: number;
  created_at: string;
  pinned_doc_name?: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  document_id?: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatQueryRequest {
  question: string;
  document_id?: string | null;
  document_ids?: string[];
  top_k?: number;
}

export interface ChatQueryResponse {
  message_id: string;
  session_id: string;
  role: 'assistant';
  answer: string;
  citations: CitationItem[];
  has_refusal: boolean;
  latency_ms: number;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  page_number?: number;
  topic?: string;
}

export interface StudyDeck {
  id: string;
  user_id: string;
  session_id?: string;
  document_id?: string;
  title: string;
  cards: Flashcard[];
  created_at: string;
}

export interface UserApiKeyConfig {
  id: string;
  provider: 'gemini' | 'grok' | 'custom';
  key_hint: string;
  base_url?: string;
  model_name?: string;
  is_active: boolean;
  created_at: string;
}

export interface ApiKeyTestResult {
  success: boolean;
  message: string;
  latency_ms?: number;
  model_tested?: string;
}

