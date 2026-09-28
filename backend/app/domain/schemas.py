from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, EmailStr, Field


# ---------------------------------------------------------------------------
# Auth Schemas
# ---------------------------------------------------------------------------
class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, description="User password (min 6 characters)")
    full_name: Optional[str] = None


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class UserResponse(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Document Schemas
# ---------------------------------------------------------------------------
class DocumentResponse(BaseModel):
    id: str
    user_id: str
    filename: str
    original_filename: str
    file_size_bytes: int
    mime_type: str
    total_pages: int
    total_chunks: int
    status: str
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DocumentUploadResponse(BaseModel):
    document_id: str
    filename: str
    status: str
    message: str


# ---------------------------------------------------------------------------
# Citation & Spotlight Schemas
# ---------------------------------------------------------------------------
class CitationItem(BaseModel):
    chunk_id: str
    document_id: str
    document_name: str
    page_number: int
    similarity_score: float
    snippet: str
    # Bounding box coordinates for precision spotlight (normalized 0..1 or text coords)
    highlight_text: Optional[str] = None


# ---------------------------------------------------------------------------
# Chat & Q&A Schemas
# ---------------------------------------------------------------------------
class ChatSessionCreate(BaseModel):
    title: Optional[str] = "New Study Session"
    document_id: Optional[str] = None


class ChatSessionResponse(BaseModel):
    id: str
    user_id: str
    document_id: Optional[str] = None
    title: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ChatQueryRequest(BaseModel):
    question: str = Field(..., min_length=1, description="Question text")
    document_id: Optional[str] = None
    document_ids: Optional[List[str]] = Field(default=None, description="Optional list of pinned document IDs for multi-doc filtering")
    top_k: int = Field(default=5, ge=1, le=15)


class ChatMessageResponse(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    citations: List[CitationItem] = Field(default_factory=list)
    has_refusal: bool = False
    latency_ms: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatQueryResponse(BaseModel):
    message_id: str
    session_id: str
    role: str = "assistant"
    answer: str
    citations: List[CitationItem] = Field(default_factory=list)
    has_refusal: bool = False
    latency_ms: int


# ---------------------------------------------------------------------------
# Unique Feature: Study Deck / Flashcard Schemas
# ---------------------------------------------------------------------------
class FlashcardItem(BaseModel):
    id: str
    front: str
    back: str
    page_number: Optional[int] = None
    topic: Optional[str] = None


class StudyDeckCreateRequest(BaseModel):
    title: Optional[str] = None
    document_id: Optional[str] = None
    prompt_context: Optional[str] = None


class StudyDeckResponse(BaseModel):
    id: str
    user_id: str
    session_id: Optional[str] = None
    document_id: Optional[str] = None
    title: str
    cards: List[FlashcardItem]
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Encrypted BYOK (Bring-Your-Own-Key) AI Settings Schemas
# ---------------------------------------------------------------------------
class ApiKeyCreateRequest(BaseModel):
    provider: str = Field(..., description="'gemini', 'grok', or 'custom'")
    api_key: str = Field(..., min_length=1, description="Plaintext API key to be encrypted and stored")
    base_url: Optional[str] = Field(None, description="Custom OpenAI-compatible base URL (e.g. https://api.x.ai/v1 or http://localhost:11434/v1)")
    model_name: Optional[str] = Field(None, description="Selected model name (e.g. gemini-2.0-flash, grok-2-latest, deepseek-chat)")
    is_active: bool = Field(default=True, description="Whether to set this provider as the active engine")


class ApiKeyResponse(BaseModel):
    id: str
    provider: str
    key_hint: str
    base_url: Optional[str] = None
    model_name: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ApiKeyTestRequest(BaseModel):
    provider: str = Field(..., description="'gemini', 'grok', or 'custom'")
    api_key: Optional[str] = Field(None, description="Plaintext key to test; if omitted, uses saved active key")
    base_url: Optional[str] = None
    model_name: Optional[str] = None


class ApiKeyTestResponse(BaseModel):
    success: bool
    message: str
    latency_ms: Optional[int] = None
    provider: str
    model_tested: Optional[str] = None
