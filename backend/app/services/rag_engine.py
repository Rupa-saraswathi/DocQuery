import os
import time
from typing import List, Dict, Any, Tuple, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.config import settings
from backend.app.domain.schemas import CitationItem, ChatQueryResponse
from backend.app.services.embedding_service import EmbeddingService
from backend.app.services.qdrant_service import QdrantService
from backend.app.services.validator import GroundingValidatorService
from backend.app.services.llm_client import LLMDispatcher


class RAGEngineService:
    def __init__(self):
        self.embedding_service = EmbeddingService()
        self.qdrant_service = QdrantService()
        self.validator = GroundingValidatorService()

    async def execute_grounded_query(
        self,
        question: str,
        user_id: str,
        document_id: Optional[str] = None,
        document_ids: Optional[List[str]] = None,
        top_k: int = settings.RETRIEVAL_TOP_K,
        db: Optional[AsyncSession] = None
    ) -> Tuple[str, List[CitationItem], bool, int]:
        """
        Executes end-to-end grounded RAG:
        1. Embeds question with MiniLM
        2. Retrieves top-K chunks from Qdrant strictly filtered by user_id and optional pinned document_id(s)
        3. Evaluates confidence threshold (>= 0.38)
        4. If below threshold -> returns refusal message (zero LLM call)
        5. If above threshold -> prompts active LLM (Gemini, Grok, or Custom via LLMDispatcher)
        Returns: (answer, citations, has_refusal, latency_ms)
        """
        start_time = time.time()

        # Step 1: Embed query string
        query_vector = self.embedding_service.embed_text(question)

        # Normalize document_id / document_ids
        doc_id_filter = document_id.strip() if (document_id and document_id.strip()) else None
        cleaned_doc_ids = [d.strip() for d in (document_ids or []) if d and d.strip()]

        # Step 2: Vector search in Qdrant with tenant filter
        search_results = self.qdrant_service.search_similar_chunks(
            query_vector=query_vector,
            user_id=user_id,
            document_id=doc_id_filter,
            document_ids=cleaned_doc_ids if cleaned_doc_ids else None,
            limit=top_k
        )

        # Step 3: Confidence threshold check
        is_targeted = bool(doc_id_filter or cleaned_doc_ids)
        is_confident, max_score, valid_chunks = self.validator.evaluate_retrieval_confidence(
            search_results=search_results,
            threshold=settings.SIMILARITY_THRESHOLD,
            is_doc_targeted=is_targeted,
            question=question
        )

        # Explicit refusal path
        if not is_confident or not valid_chunks:
            latency_ms = int((time.time() - start_time) * 1000)
            return (
                "This topic is not covered in your uploaded documents. Please ask a question related to your uploaded study material.",
                [],
                True,
                latency_ms
            )

        # Step 4: Build context and citations
        context_blocks = []
        citations: List[CitationItem] = []
        
        for chunk in valid_chunks:
            payload = chunk.payload
            page_num = payload.get("page_number", 1)
            doc_id = payload.get("document_id", "")
            doc_name = payload.get("document_name", "Document")
            chunk_id = payload.get("chunk_id", str(chunk.id))
            text = payload.get("text", "")

            context_blocks.append(f"[Document: {doc_name}, Page: {page_num}]\n{text}")
            
            # Short snippet for highlight/citation
            snippet = text[:160] + "..." if len(text) > 160 else text
            
            citations.append(
                CitationItem(
                    chunk_id=chunk_id,
                    document_id=doc_id,
                    document_name=doc_name,
                    page_number=page_num,
                    similarity_score=round(float(chunk.score), 3),
                    snippet=snippet,
                    highlight_text=text[:80]
                )
            )

        joined_context = "\n\n---\n\n".join(context_blocks)

        prompt = f"""You are DocQuery, an ultra-precise study and research assistant.
Answer the user's question using ONLY the retrieved context below.

STRICT RULES:
1. Ground every statement strictly in the context.
2. For each key claim or fact, cite the specific page number in parentheses like (p. {citations[0].page_number}).
3. If the context does not contain enough information to answer completely, explicitly state what is known from the text and what is missing. Do NOT make up facts.
4. Keep the answer clear, structured, and easy to read.

CONTEXT:
{joined_context}

QUESTION:
{question}

ANSWER:"""

        # Step 5: Generate answer via LLMDispatcher (supports active BYOK key or fallback)
        try:
            answer = await LLMDispatcher.generate_text(
                prompt=prompt,
                user_id=user_id,
                db=db,
                system_prompt="You are DocQuery, a grounded study assistant. Ground all statements strictly in context and cite page numbers."
            )
            if not answer or answer.strip() == "":
                answer = (
                    "**[Offline Mode / API Key Required]**\n"
                    "Retrieved matching source pages successfully, but no active LLM API Key is configured in Settings or .env.\n\n"
                    f"**Matching Context Summary:**\n" + "\n".join([f"- **Page {c.page_number}**: {c.snippet}" for c in citations])
                )
        except Exception as e:
            answer = f"Error during grounded answer generation: {str(e)}"

        latency_ms = int((time.time() - start_time) * 1000)
        return answer, citations, False, latency_ms

