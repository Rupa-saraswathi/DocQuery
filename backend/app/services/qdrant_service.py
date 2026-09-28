import os
from typing import List, Dict, Any, Optional
from qdrant_client import QdrantClient
from qdrant_client.http import models as rest_models
from qdrant_client.http.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
from backend.app.core.config import settings


class QdrantService:
    _instance = None
    _client = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(QdrantService, cls).__new__(cls)
            
            # Persistent local Qdrant or host/port connection
            if os.getenv("USE_REMOTE_QDRANT", "false").lower() == "true":
                cls._client = QdrantClient(host=settings.QDRANT_HOST, port=settings.QDRANT_PORT)
            else:
                os.makedirs(settings.QDRANT_PATH, exist_ok=True)
                cls._client = QdrantClient(path=settings.QDRANT_PATH)
                
            cls._init_collection()
        return cls._instance

    @classmethod
    def _init_collection(cls):
        collections = [c.name for c in cls._client.get_collections().collections]
        if settings.QDRANT_COLLECTION_NAME not in collections:
            cls._client.create_collection(
                collection_name=settings.QDRANT_COLLECTION_NAME,
                vectors_config=VectorParams(
                    size=settings.EMBEDDING_DIM,
                    distance=Distance.COSINE
                ),
                hnsw_config=rest_models.HnswConfigDiff(
                    m=16,
                    ef_construct=100
                )
            )

    @property
    def client(self) -> QdrantClient:
        return self._client

    def upsert_chunks(
        self,
        points: List[PointStruct]
    ):
        """Batch upsert points to Qdrant collection."""
        if points:
            self._client.upsert(
                collection_name=settings.QDRANT_COLLECTION_NAME,
                points=points
            )

    def search_similar_chunks(
        self,
        query_vector: List[float],
        user_id: str,
        document_id: Optional[str] = None,
        document_ids: Optional[List[str]] = None,
        limit: int = settings.RETRIEVAL_TOP_K
    ) -> List[Any]:
        """
        Search for top-K chunks strictly filtered by user_id to enforce multi-tenant isolation.
        Supports single document_id or list of pinned document_ids.
        """
        filter_conditions = [
            FieldCondition(
                key="user_id",
                match=MatchValue(value=user_id)
            )
        ]

        # Consolidate single document_id and document_ids list
        target_doc_ids: List[str] = []
        if document_ids:
            target_doc_ids.extend([d for d in document_ids if d and d.strip()])
        if document_id and document_id.strip() and document_id.strip() not in target_doc_ids:
            target_doc_ids.append(document_id.strip())

        if len(target_doc_ids) == 1:
            filter_conditions.append(
                FieldCondition(
                    key="document_id",
                    match=MatchValue(value=target_doc_ids[0])
                )
            )
        elif len(target_doc_ids) > 1:
            filter_conditions.append(
                FieldCondition(
                    key="document_id",
                    match=rest_models.MatchAny(any=target_doc_ids)
                )
            )

        tenant_filter = Filter(must=filter_conditions)

        if hasattr(self._client, "query_points"):
            response = self._client.query_points(
                collection_name=settings.QDRANT_COLLECTION_NAME,
                query=query_vector,
                query_filter=tenant_filter,
                limit=limit,
                with_payload=True
            )
            return response.points
        else:
            results = self._client.search(
                collection_name=settings.QDRANT_COLLECTION_NAME,
                query_vector=query_vector,
                query_filter=tenant_filter,
                limit=limit,
                with_payload=True
            )
            return results

    def delete_document_vectors(self, user_id: str, document_id: str):
        """Purge all vector embeddings for a specific document belonging to a user."""
        self._client.delete(
            collection_name=settings.QDRANT_COLLECTION_NAME,
            points_selector=Filter(
                must=[
                    FieldCondition(key="user_id", match=MatchValue(value=user_id)),
                    FieldCondition(key="document_id", match=MatchValue(value=document_id))
                ]
            )
        )
