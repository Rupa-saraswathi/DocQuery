import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from backend.app.core.database import get_db
from backend.app.api.deps import get_current_user
from backend.app.domain.models import User, ChatSession, ChatMessage, StudyDeck, Document
from backend.app.domain.schemas import (
    ChatSessionCreate,
    ChatSessionResponse,
    ChatQueryRequest,
    ChatQueryResponse,
    ChatMessageResponse,
    CitationItem,
    StudyDeckCreateRequest,
    StudyDeckResponse,
    FlashcardItem
)
from backend.app.services.rag_engine import RAGEngineService
from backend.app.services.study_deck_service import StudyDeckService

router = APIRouter(prefix="/api/chat", tags=["Chat & Q&A"])


@router.post("/sessions", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_chat_session(
    req: ChatSessionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new chat session for Q&A."""
    session = ChatSession(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        document_id=req.document_id,
        title=req.title or "New Study Session"
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return ChatSessionResponse.model_validate(session)


@router.get("/sessions", response_model=List[ChatSessionResponse])
async def list_chat_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all chat sessions for the authenticated user."""
    stmt = select(ChatSession).where(ChatSession.user_id == current_user.id).order_by(ChatSession.created_at.desc())
    result = await db.execute(stmt)
    sessions = result.scalars().all()
    return [ChatSessionResponse.model_validate(s) for s in sessions]


@router.get("/sessions/{session_id}/history", response_model=List[ChatMessageResponse])
async def get_session_history(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get turn-by-turn chat history for a session."""
    stmt = select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    res = await db.execute(stmt)
    session = res.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found.")

    msg_stmt = select(ChatMessage).where(ChatMessage.session_id == session_id).order_by(ChatMessage.created_at.asc())
    msg_res = await db.execute(msg_stmt)
    messages = msg_res.scalars().all()

    formatted = []
    for m in messages:
        citations = [CitationItem(**c) for c in (m.citations_json or [])]
        formatted.append(
            ChatMessageResponse(
                id=m.id,
                session_id=m.session_id,
                role=m.role,
                content=m.content,
                citations=citations,
                has_refusal=m.has_refusal,
                latency_ms=m.latency_ms,
                created_at=m.created_at
            )
        )
    return formatted


@router.post("/sessions/{session_id}/query", response_model=ChatQueryResponse)
async def query_chat_session(
    session_id: str,
    req: ChatQueryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Submit a question to the session.
    Performs vector retrieval, threshold check (>=0.38), grounded LLM generation, and attaches page citations.
    """
    stmt = select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    res = await db.execute(stmt)
    session = res.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found.")

    # 1. Record User Message
    user_msg = ChatMessage(
        id=str(uuid.uuid4()),
        session_id=session.id,
        user_id=current_user.id,
        role="user",
        content=req.question,
        citations_json=[]
    )
    db.add(user_msg)

    # 2. Execute Grounded RAG Pipeline
    rag_service = RAGEngineService()
    doc_filter_id = req.document_id or session.document_id
    
    answer, citations, has_refusal, latency_ms = await rag_service.execute_grounded_query(
        question=req.question,
        user_id=current_user.id,
        document_id=doc_filter_id,
        document_ids=req.document_ids,
        top_k=req.top_k,
        db=db
    )

    # 3. Record Assistant Message
    citations_data = [c.model_dump() for c in citations]
    asst_msg_id = str(uuid.uuid4())
    asst_msg = ChatMessage(
        id=asst_msg_id,
        session_id=session.id,
        user_id=current_user.id,
        role="assistant",
        content=answer,
        citations_json=citations_data,
        has_refusal=has_refusal,
        latency_ms=latency_ms
    )
    db.add(asst_msg)
    
    # Auto-update session title if default
    if session.title == "New Study Session" and len(req.question) > 3:
        session.title = req.question[:35] + ("..." if len(req.question) > 35 else "")

    await db.commit()

    return ChatQueryResponse(
        message_id=asst_msg_id,
        session_id=session.id,
        role="assistant",
        answer=answer,
        citations=citations,
        has_refusal=has_refusal,
        latency_ms=latency_ms
    )


@router.post("/sessions/{session_id}/generate-study-deck", response_model=StudyDeckResponse)
async def generate_study_deck(
    session_id: str,
    req: StudyDeckCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Unique Feature: Synthesizes high-yield active-recall flashcards from document & session context.
    """
    stmt = select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    res = await db.execute(stmt)
    session = res.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found.")

    deck_service = StudyDeckService()
    cards = await deck_service.synthesize_deck_from_context(
        user_id=current_user.id,
        document_id=req.document_id or session.document_id,
        context_text=req.prompt_context,
        db=db
    )

    deck_id = str(uuid.uuid4())
    deck_title = req.title or f"Study Deck: {session.title}"
    cards_data = [c.model_dump() for c in cards]

    new_deck = StudyDeck(
        id=deck_id,
        user_id=current_user.id,
        session_id=session.id,
        document_id=req.document_id or session.document_id,
        title=deck_title,
        cards_json=cards_data
    )
    db.add(new_deck)
    await db.commit()
    await db.refresh(new_deck)

    return StudyDeckResponse(
        id=new_deck.id,
        user_id=new_deck.user_id,
        session_id=new_deck.session_id,
        document_id=new_deck.document_id,
        title=new_deck.title,
        cards=cards,
        created_at=new_deck.created_at
    )


@router.delete("/sessions/{session_id}", status_code=status.HTTP_200_OK)
async def delete_chat_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a chat session and all messages."""
    stmt = select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    res = await db.execute(stmt)
    session = res.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found.")

    await db.delete(session)
    await db.commit()
    return {"message": "Chat session deleted.", "session_id": session_id}
