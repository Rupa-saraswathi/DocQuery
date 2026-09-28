# DocQuery 📄✨

> **Grounded Document Q&A & Active Recall Study Assistant**
> *Stop skimming your files. Ask anything, get grounded answers with click-to-verify page citations, and synthesize active recall study decks.*

---

## 🌟 Key Features

1. **100% Fact Grounding & Anti-Hallucination:**
   - Enforces a minimum **Cosine Similarity Threshold ($\ge 0.55$)**.
   - If an answer is not in the uploaded documents, DocQuery explicitly refuses rather than hallucinating.
2. **Click-to-Verify Page Citations:**
   - Every claim links directly to the cited page in the source PDF.
3. **⚡ Precision Passage Spotlight (Unique Feature):**
   - Clicking a citation badge auto-scrolls the integrated PDF.js canvas and illuminates a glowing spotlight overlay on the exact cited page passage.
4. **🧠 AI Study Deck Synthesizer ("Exam Cram Mode"):**
   - Instantly extracts key concepts, formulas, and definitions from cited passages into interactive, flippable flashcards.
5. **Inconsistency-Free Dark & Light Themes:**
   - Full semantic HSL design system with zero color discrepancies.
6. **Multi-Tenant Vector Isolation:**
   - All vector payloads and database queries are strictly partitioned by `user_id`.

---

## 🏗️ Architecture Stack

- **Backend:** FastAPI (Python 3.10+), SQLAlchemy 2.0 Async, Argon2id & JWT Authentication, PyMuPDF (fitz).
- **Vector Engine:** Qdrant HNSW vector index with Cosine similarity distance.
- **Embedding Model:** Local `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions).
- **LLM:** Google Gemini 2.0 Flash / Flash-Lite via official `google-genai` SDK.
- **Frontend:** React 18, TypeScript, Vite, PDF.js (`pdfjs-dist`), Lucide Icons, HSL CSS Design Tokens.
- **Production Deployment:** Docker, Multi-stage Dockerfiles, Nginx Alpine reverse proxy, Docker Compose.

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Python 3.10+
- Node.js 18+
- A Google Gemini API Key ([AI Studio](https://aistudio.google.com/apikey))

### 2. Backend Setup
```bash
# Clone the repository
git clone https://github.com/Rupa-saraswathi/DocQuery.git
cd DocQuery

# Install dependencies
pip install -r requirements.txt
pip install pymupdf qdrant-client argon2-cffi "sqlalchemy>=2.0" aiosqlite passlib

# Copy environment template
cp .env.example .env
# Edit .env and paste your GEMINI_API_KEY

# Start Backend Server
python backend/run.py
```
Backend API will be live at `http://127.0.0.1:8000` with interactive Swagger docs at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend Web App will be live at `http://localhost:5173`.

---

## 🐳 Production Deployment (Docker)

```bash
# Start all containers (PostgreSQL, Qdrant, FastAPI Backend, Nginx + React Frontend)
docker compose -f docker-compose.prod.yml up --build -d
```
Access the application on port `80`: `http://localhost`.

---

## 🧪 Testing

```bash
# Run backend unit tests (Security, Semantic Chunker, Confidence Validator)
python -m pytest backend/tests/test_backend.py
```
