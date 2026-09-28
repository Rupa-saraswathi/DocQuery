from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from backend.app.domain.models import User, Document, DocumentChunk
from backend.app.domain.schemas import UserRegisterRequest, UserLoginRequest, TokenResponse, UserResponse
from backend.app.core.security import verify_password, get_password_hash, create_access_token


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_user_by_email(self, email: str) -> Optional[User]:
        stmt = select(User).where(User.email == email.lower().strip())
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_user_by_id(self, user_id: str) -> Optional[User]:
        stmt = select(User).where(User.id == user_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def register_user(self, req: UserRegisterRequest) -> TokenResponse:
        existing = await self.get_user_by_email(req.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this email already exists."
            )

        hashed = get_password_hash(req.password)
        new_user = User(
            email=req.email.lower().strip(),
            hashed_password=hashed,
            full_name=req.full_name
        )
        self.db.add(new_user)
        await self.db.commit()
        await self.db.refresh(new_user)

        token = create_access_token(
            subject=new_user.id,
            extra_claims={"email": new_user.email}
        )

        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user=UserResponse.model_validate(new_user)
        )

    async def authenticate_user(self, req: UserLoginRequest) -> TokenResponse:
        user = await self.get_user_by_email(req.email)
        if not user or not verify_password(req.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive."
            )

        token = create_access_token(
            subject=user.id,
            extra_claims={"email": user.email}
        )

        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user=UserResponse.model_validate(user)
        )

    async def get_or_create_demo_user(self) -> TokenResponse:
        demo_email = "demo@docquery.com"
        user = await self.get_user_by_email(demo_email)
        is_new = False
        if not user:
            hashed = get_password_hash("DemoUser123!")
            user = User(
                email=demo_email,
                hashed_password=hashed,
                full_name="Alex Rivers (Demo)"
            )
            self.db.add(user)
            await self.db.commit()
            await self.db.refresh(user)
            is_new = True

        # Check if demo user has documents
        stmt = select(Document).where(Document.user_id == user.id)
        res = await self.db.execute(stmt)
        docs = res.scalars().all()

        if len(docs) == 0:
            import os
            import shutil
            import uuid
            from backend.app.core.config import settings
            from backend.app.api.document_routes import process_document_background

            # Check for sample PDF in root
            sample_pdf_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../DocQuery RAG-Based Document Q&A _ Study Assistant _Stop searching your files.pdf"))
            if not os.path.exists(sample_pdf_path):
                sample_pdf_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../Product Vision & Core Value Prop.pdf"))

            if os.path.exists(sample_pdf_path):
                doc_id = str(uuid.uuid4())
                filename = "DocQuery_Architecture_&_Study_Guide.pdf"
                dest_path = os.path.join(settings.UPLOAD_DIR, f"{doc_id}_{filename}")
                shutil.copyfile(sample_pdf_path, dest_path)

                demo_doc = Document(
                    id=doc_id,
                    user_id=user.id,
                    filename=filename,
                    original_filename=filename,
                    file_path=dest_path,
                    file_size_bytes=os.path.getsize(dest_path),
                    mime_type="application/pdf",
                    status="processing"
                )
                self.db.add(demo_doc)
                await self.db.commit()

                # Process immediately
                await process_document_background(
                    document_id=demo_doc.id,
                    file_path=dest_path,
                    user_id=user.id,
                    filename=filename
                )

        token = create_access_token(
            subject=user.id,
            extra_claims={"email": user.email}
        )

        return TokenResponse(
            access_token=token,
            token_type="bearer",
            user=UserResponse.model_validate(user)
        )
