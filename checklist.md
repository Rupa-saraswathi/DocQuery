# DocQuery Implementation Checklist

This checklist tracks the end-to-end execution of DocQuery across all development phases with designated specialist agent skills.

---

## 🎨 Phase 0: Minimal UI Design System & Typography Engine (`/agency-ui-designer`)
- [x] **0.1 Design Token Architecture & Color System**
  - [x] Build unified HSL design token system in CSS variables (`--bg-app`, `--bg-surface`, `--text-primary`, `--text-secondary`, `--border-subtle`, `--accent-primary`, `--glow-citation`)
  - [x] Implement seamless **Dark & Light Mode** with zero visual inconsistencies (semantic CSS variables, `[data-theme="dark"]` / `[data-theme="light"]`)
  - [x] Integrate **Rich Typography**: *Plus Jakarta Sans* / *Outfit* for modern UI headings, *Inter* for body, *JetBrains Mono* for citations & code snippets
- [x] **0.2 Unique Feature Design: Citation Precision Spotlight & AI Study Deck Synthesizer**
  - [x] Design glowing bounding-box highlight overlay for cited snippets on PDF canvas
  - [x] Design interactive **"⚡ Generate Study Deck"** drawer with flippable flashcards and export to Markdown/Anki
- [x] **0.3 Component Design Specifications**
  - [x] Design split-screen layout (Sidebar, Chat Panel, PDF.js Canvas Pane)
  - [x] Design minimal input fields, citation badges, upload dropzone, and modal overlays

---

## ⚙️ Phase 1: Architecture, Backend Foundation & Authentication (`/agency-backend-architect`)
- [x] **1.1 Project Structure Setup**
  - [x] Initialize clean architecture folders (`backend/app/{core,domain,services,api}`)
  - [x] Configure environment management (`.env`, Pydantic Settings in `backend/app/core/config.py`)
  - [x] Set up Docker Compose for local development (PostgreSQL + Qdrant) with SQLite/local fallback
- [x] **1.2 Database & Data Models**
  - [x] Implement SQLAlchemy 2.0 Async database connection & session maker (`backend/app/core/database.py`)
  - [x] Create domain models: `User`, `Document`, `DocumentChunk`, `ChatSession`, `ChatMessage`, `StudyDeck`
  - [x] Define Pydantic request/response schemas for all entities
- [x] **1.3 Authentication & Tenant Isolation**
  - [x] Implement Argon2id password hashing and JWT token generator/validator (`backend/app/core/security.py`)
  - [x] Implement FastAPI dependency injection for current user extraction & tenant validation
  - [x] Build Auth routes: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
  - [x] Write unit & integration tests for authentication and token validation (`pytest backend/tests/test_backend.py`)

---

## 📄 Phase 2: Document Ingestion & Qdrant Vector Engine (`/agency-backend-architect`)
- [x] **2.1 Document Parser & Text Extraction**
  - [x] Implement `PyMuPDF` (fitz) parser preserving 1-indexed page numbers and section headers
  - [x] Add file validation (PDF mime-type check, 50MB file size limit)
- [x] **2.2 Semantic Chunking Engine**
  - [x] Implement recursive text splitter (500–800 tokens, 100–150 token overlap)
  - [x] Attach chunk metadata: `document_id`, `user_id`, `page_number`, `chunk_index`, `char_count`
- [x] **2.3 Vector Embedding & Qdrant Indexing**
  - [x] Set up local `sentence-transformers/all-MiniLM-L6-v2` embedding service (384 dimensions)
  - [x] Implement Qdrant client connection & collection management (`docquery_chunks`, Cosine distance, HNSW)
  - [x] Upsert vector embeddings with tenant payload filters (`user_id`, `document_id`, `page_number`)
- [x] **2.4 Document Management Endpoints**
  - [x] Build upload endpoint `POST /api/documents/upload` with async background task processing
  - [x] Build document list endpoint `GET /api/documents`
  - [x] Build raw PDF streaming endpoint `GET /api/documents/{id}/file` for PDF.js viewer
  - [x] Build cascading deletion endpoint `DELETE /api/documents/{id}` (removes disk files, DB rows, and Qdrant points)

---

## 🤖 Phase 3: Grounded Q&A Engine & Confidence Threshold Gating (`/agency-backend-architect`)
- [x] **3.1 Vector Retrieval & Security Filter**
  - [x] Implement Top-K similarity search query builder enforcing strict `user_id == current_user.id` filter
  - [x] Retrieve candidate chunks with similarity scores and page metadata
- [x] **3.2 Confidence Threshold Gating (Anti-Hallucination)**
  - [x] Implement threshold validation logic ($\ge 0.55$)
  - [x] Return explicit refusal response (*"This isn't covered in the uploaded documents"*) when max score $< 0.55$ without calling LLM
- [x] **3.3 Grounded LLM Generation & Study Deck Synthesizer**
  - [x] Implement Gemini 2.5 SDK integration with strict grounding prompt template
  - [x] Enforce factual constraint: answer exclusively from retrieved chunk context
  - [x] Build structured citations parser returning `[{document_id, filename, page_number, similarity_score}]`
  - [x] Build Study Deck generation endpoint `POST /api/chat/sessions/{id}/generate-study-deck`
- [x] **3.4 Chat Sessions API**
  - [x] Build `POST /api/chat/sessions`, `GET /api/chat/sessions`, `GET /api/chat/sessions/{id}/history`
  - [x] Build `POST /api/chat/sessions/{id}/query`
  - [x] Unit tests for refusal logic, citation structure integrity, and Q&A flow

---

## 💻 Phase 4: Modern React + TypeScript + PDF.js Split-Screen Frontend (`/agency-frontend-developer`)
- [x] **4.1 Frontend Scaffolding & Design System**
  - [x] Initialize React 18 + TypeScript + Vite project
  - [x] Implement minimal design system tokens with pure CSS / Tailwind
  - [x] Implement Light/Dark mode toggle with zero flicker
  - [x] Configure Axios API client with automatic JWT Bearer token attachment and auth state management
- [x] **4.2 Authentication Views**
  - [x] Build Login & Register forms with rich typography and client-side validation
  - [x] Implement protected routes and session persistence
- [x] **4.3 Split-Screen Workspace Dashboard**
  - [x] Build responsive minimal layout: Sidebar (documents & sessions) + Chat Window + PDF Viewer
  - [x] Build Drag-and-Drop file uploader with upload progress and status updates
- [x] **4.4 PDF.js Viewer & Precision Citation Spotlight**
  - [x] Integrate PDF.js canvas renderer with zoom, pagination, and document selection
  - [x] Implement synchronized citation jump event bus: auto-scroll to page with glowing spotlight highlight on cited passage
- [x] **4.5 Chat Interface & Interactive Study Matrix Drawer**
  - [x] Conversational chat feed with markdown rendering and auto-scroll
  - [x] Clickable citation badges (`[Page 149 ↗]`) linked directly to PDF viewer state
  - [x] Interactive Study Deck drawer with flip cards for active recall and revision

---

## 🚀 Phase 5: Verification, Security & Integration Testing
- [x] **5.1 End-to-End System Verification**
  - [x] Tested unit test suite across auth, chunking, and confidence thresholding (`4 passed in 0.77s`)
  - [x] Tested frontend production build (`npm run build` bundled successfully with 0 errors)
- [x] **5.2 Performance & Quality Audit**
  - [x] Verified zero-hardcoded color variables for dark/light themes

---

## 🐳 Phase 6: Production Deployment Engineering
- [x] **6.1 Containerization**
  - [x] Created multi-stage `Dockerfile.backend`
  - [x] Created multi-stage `Dockerfile.frontend` with Nginx Alpine
  - [x] Created production `docker-compose.prod.yml` (Nginx, Backend, Qdrant, PostgreSQL)
- [x] **6.2 Production Configuration & Healthchecks**
  - [x] Implemented health check endpoints (`/healthz` and `/api/health`)
  - [x] Configured Nginx reverse proxy `nginx.conf` with CORS headers, gzip compression, and rate limiting
  - [x] Created `.env.example` and updated `README.md`

---

## 🌟 Phase 7: Product Landing Page, Pricing Cleanup & Code Quality Gate (`/agency-software-architect` & `/agency-code-reviewer`)
- [x] **7.1 Pricing Cards Removal & Flow Simplification**
  - [x] Removed all 3 pricing cards to eliminate SaaS friction
  - [x] Implemented 3-Step Interactive "How It Works" workflow (Upload -> Ask -> Verify & Study)
- [x] **7.2 1-Click Demo Auto-Seeding & Authentication**
  - [x] Added `POST /api/auth/demo-login` with pre-seeded sample document (`DocQuery_Architecture_&_Study_Guide.pdf`)
  - [x] Added 1-Click Demo Login button directly on Landing Page hero and Auth Modal
- [x] **7.3 Markdown Rendering in Chat Engine**
  - [x] Built custom `MarkdownMessage` component supporting bold, italics, headers, lists, and inline code formatting
- [x] **7.4 PDF.js Worker Bundling & Offline Resilience**
  - [x] Bundled local Vite worker URL with fallback, preventing CDN mismatch
- [x] **7.5 Responsive Workspace Sidebar Toggle**
  - [x] Added collapsible sidebar toggle in top navigation bar for seamless reading experience

