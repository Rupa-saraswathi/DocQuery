import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # App Information
    APP_NAME: str = "DocQuery"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    
    # Security & Auth
    SECRET_KEY: str = "docquery-super-secret-key-change-in-production-2026-xyz"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database (Defaults to local SQLite async, easily swapped with PostgreSQL via env)
    DATABASE_URL: str = "sqlite+aiosqlite:///./docquery.db"
    
    # Qdrant Vector Store (Supports local path or remote server)
    QDRANT_HOST: str = "localhost"
    QDRANT_PORT: int = 6333
    QDRANT_PATH: str = "./qdrant_storage"  # Used if host is local/embedded
    QDRANT_COLLECTION_NAME: str = "docquery_chunks"
    
    # Embedding Model
    EMBEDDING_MODEL_NAME: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIM: int = 384
    
    # LLM Service (Google Gemini)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash-lite"
    
    # Retrieval & Confidence Gating Parameters
    RETRIEVAL_TOP_K: int = 6
    SIMILARITY_THRESHOLD: float = 0.38
    CHUNK_SIZE: int = 700
    CHUNK_OVERLAP: int = 100
    
    # Storage
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_SIZE_BYTES: int = 50 * 1024 * 1024  # 50 MB
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()

# Ensure required local directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.QDRANT_PATH, exist_ok=True)
