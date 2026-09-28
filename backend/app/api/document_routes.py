import os
import uuid
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from qdrant_client.http.models import PointStruct

from backend.app.core.config import settings
from backend.app.core.database import get_db, AsyncSessionLocal
from backend.app.api.deps import get_current_user
from backend.app.domain.models import User, Document, DocumentChunk
from backend.app.domain.schemas import DocumentResponse, DocumentUploadResponse
from backend.app.services.doc_parser import DocumentParserService
from backend.app.services.chunker import SemanticChunkerService
from backend.app.services.embedding_service import EmbeddingService
from backend.app.services.qdrant_service import QdrantService

router = APIRouter(prefix="/api/documents", tags=["Documents"])


async def process_document_background(document_id: str, file_path: str, user_id: str, filename: str):
    """
    Background worker for asynchronous parsing, chunking, embedding, and vector upserting.
    """
    async with AsyncSessionLocal() as db:
        stmt = select(Document).where(Document.id == document_id)
        result = await db.execute(stmt)
        doc = result.scalar_one_or_none()
        if not doc:
            return

        try:
            with open(file_path, "rb") as f:
                pdf_bytes = f.read()

            # Step 1: Parse PDF
            pages, total_pages = DocumentParserService.parse_pdf_bytes(pdf_bytes)
            doc.total_pages = total_pages

            # Step 2: Semantic Chunking
            chunker = SemanticChunkerService()
            all_chunks = []
            chunk_idx_counter = 1

            for page in pages:
                if not page.text:
                    continue
                page_chunks = chunker.split_page_text(page.text, page.page_number)
                for c in page_chunks:
                    all_chunks.append({
                        "chunk_id": str(uuid.uuid4()),
                        "page_number": c.page_number,
                        "chunk_index": chunk_idx_counter,
                        "text": c.text,
                        "token_count": c.token_count,
                        "char_count": c.char_count
                    })
                    chunk_idx_counter += 1

            doc.total_chunks = len(all_chunks)

            # Step 3: Embed Chunks
            if all_chunks:
                embedder = EmbeddingService()
                texts = [c["text"] for c in all_chunks]
                embeddings = embedder.embed_batch(texts)

                # Step 4: Qdrant Vector Upsert
                qdrant_service = QdrantService()
                points = []
                for chunk_data, emb in zip(all_chunks, embeddings):
                    # Save chunk to DB
                    db_chunk = DocumentChunk(
                        id=chunk_data["chunk_id"],
                        document_id=doc.id,
                        user_id=user_id,
                        page_number=chunk_data["page_number"],
                        chunk_index=chunk_data["chunk_index"],
                        char_count=chunk_data["char_count"],
                        token_count=chunk_data["token_count"],
                        content_snippet=chunk_data["text"][:300]
                    )
                    db.add(db_chunk)

                    # Qdrant Point
                    points.append(
                        PointStruct(
                            id=chunk_data["chunk_id"],
                            vector=emb,
                            payload={
                                "chunk_id": chunk_data["chunk_id"],
                                "document_id": doc.id,
                                "document_name": filename,
                                "user_id": user_id,
                                "page_number": chunk_data["page_number"],
                                "chunk_index": chunk_data["chunk_index"],
                                "text": chunk_data["text"]
                            }
                        )
                    )

                qdrant_service.upsert_chunks(points)

            doc.status = "ready"
            await db.commit()

        except Exception as e:
            doc.status = "failed"
            doc.error_message = str(e)
            await db.commit()


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload a PDF document. Stores raw file and triggers background async text extraction, chunking, and embedding.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF documents are supported for upload."
        )

    file_bytes = await file.read()
    if len(file_bytes) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds the 50MB limit."
        )

    # Save to disk
    doc_id = str(uuid.uuid4())
    safe_filename = f"{doc_id}_{os.path.basename(file.filename)}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)

    with open(file_path, "wb") as f:
        f.write(file_bytes)

    # Create Document record
    new_doc = Document(
        id=doc_id,
        user_id=current_user.id,
        filename=file.filename,
        original_filename=file.filename,
        file_path=file_path,
        file_size_bytes=len(file_bytes),
        mime_type="application/pdf",
        status="processing"
    )
    db.add(new_doc)
    await db.commit()
    await db.refresh(new_doc)

    # Enqueue background processing
    background_tasks.add_task(
        process_document_background,
        document_id=new_doc.id,
        file_path=file_path,
        user_id=current_user.id,
        filename=file.filename
    )

    return DocumentUploadResponse(
        document_id=new_doc.id,
        filename=new_doc.filename,
        status="processing",
        message="Document uploaded successfully. Background indexing started."
    )


@router.get("", response_model=List[DocumentResponse])
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all documents belonging to the authenticated user."""
    stmt = select(Document).where(Document.user_id == current_user.id).order_by(Document.created_at.desc())
    result = await db.execute(stmt)
    docs = result.scalars().all()
    return [DocumentResponse.model_validate(d) for d in docs]


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get metadata for a specific document."""
    stmt = select(Document).where(Document.id == document_id, Document.user_id == current_user.id)
    result = await db.execute(stmt)
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    return DocumentResponse.model_validate(doc)


@router.get("/{document_id}/file")
async def get_document_raw_file(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Stream raw PDF file to frontend for rendering in PDF.js canvas viewer."""
    stmt = select(Document).where(Document.id == document_id, Document.user_id == current_user.id)
    result = await db.execute(stmt)
    doc = result.scalar_one_or_none()
    if not doc or not os.path.exists(doc.file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found.")

    return FileResponse(
        path=doc.file_path,
        media_type="application/pdf"
    )


@router.delete("/{document_id}", status_code=status.HTTP_200_OK)
async def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Cascading delete: removes raw file from disk, rows from database, and vector embeddings from Qdrant.
    """
    stmt = select(Document).where(Document.id == document_id, Document.user_id == current_user.id)
    result = await db.execute(stmt)
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    # 1. Delete file from disk
    if os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except Exception:
            pass

    # 2. Delete vectors from Qdrant
    qdrant_service = QdrantService()
    qdrant_service.delete_document_vectors(user_id=current_user.id, document_id=doc.id)

    # 3. Delete from DB (cascades to chunks)
    await db.delete(doc)
    await db.commit()

    return {"message": "Document and all vector embeddings permanently deleted.", "document_id": document_id}
