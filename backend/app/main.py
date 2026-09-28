from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.core.database import init_db
from backend.app.api.auth_routes import router as auth_router
from backend.app.api.document_routes import router as document_router
from backend.app.api.chat_routes import router as chat_router
from backend.app.api.settings_routes import router as settings_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize Database tables
    await init_db()
    yield
    # Shutdown logic if needed


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="RAG-Based Document Q&A & Study Assistant API with Precision Citations & Threshold Gating.",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth_router)
app.include_router(document_router)
app.include_router(chat_router)
app.include_router(settings_router)


@app.get("/", tags=["Root"])
async def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "operational",
        "docs_url": "/docs"
    }


@app.get("/healthz", tags=["Health"])
@app.get("/api/health", tags=["Health"])
async def health_check():
    """Production health check endpoint for container orchestrators."""
    return {
        "status": "healthy",
        "version": settings.APP_VERSION,
        "service": "backend"
    }
