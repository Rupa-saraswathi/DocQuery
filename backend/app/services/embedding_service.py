from typing import List
from sentence_transformers import SentenceTransformer
from backend.app.core.config import settings


class EmbeddingService:
    _instance = None
    _model = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(EmbeddingService, cls).__new__(cls)
            cls._model = SentenceTransformer(settings.EMBEDDING_MODEL_NAME)
        return cls._instance

    @property
    def model(self) -> SentenceTransformer:
        return self._model

    def embed_text(self, text: str) -> List[float]:
        """Generate a 384-dimensional dense embedding vector for a single string."""
        embedding = self._model.encode(text, convert_to_numpy=True, normalize_embeddings=True)
        return embedding.tolist()

    def embed_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate normalized embeddings for a list of text strings in batch."""
        if not texts:
            return []
        embeddings = self._model.encode(texts, batch_size=32, convert_to_numpy=True, normalize_embeddings=True)
        return embeddings.tolist()
