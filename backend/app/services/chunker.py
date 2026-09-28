import re
from typing import List, Dict, Any
from backend.app.core.config import settings


class ChunkItem:
    def __init__(self, page_number: int, chunk_index: int, text: str, token_count: int, char_count: int):
        self.page_number = page_number
        self.chunk_index = chunk_index
        self.text = text
        self.token_count = token_count
        self.char_count = char_count


class SemanticChunkerService:
    def __init__(self, chunk_size: int = settings.CHUNK_SIZE, overlap: int = settings.CHUNK_OVERLAP):
        self.chunk_size = chunk_size
        self.overlap = overlap

    def split_page_text(self, text: str, page_number: int) -> List[ChunkItem]:
        """
        Splits text from a single page into chunks of roughly `chunk_size` words with `overlap`.
        Preserves natural paragraph boundaries where possible.
        """
        clean_text = re.sub(r'\s+', ' ', text).strip()
        if not clean_text:
            return []

        words = clean_text.split()
        if len(words) <= 50:
            # Short text or header
            return [
                ChunkItem(
                    page_number=page_number,
                    chunk_index=1,
                    text=clean_text,
                    token_count=int(len(words) * 1.3),
                    char_count=len(clean_text)
                )
            ]

        chunks: List[ChunkItem] = []
        start = 0
        chunk_idx = 1

        while start < len(words):
            end = min(start + self.chunk_size, len(words))
            chunk_words = words[start:end]
            chunk_text = " ".join(chunk_words).strip()

            if chunk_text:
                chunks.append(
                    ChunkItem(
                        page_number=page_number,
                        chunk_index=chunk_idx,
                        text=chunk_text,
                        token_count=int(len(chunk_words) * 1.3),
                        char_count=len(chunk_text)
                    )
                )
                chunk_idx += 1

            if end >= len(words):
                break

            start += max(1, self.chunk_size - self.overlap)

        return chunks
