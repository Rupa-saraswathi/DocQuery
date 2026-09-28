import time
import httpx
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from google import genai

from backend.app.core.database import get_db
from backend.app.api.deps import get_current_user
from backend.app.core.crypto import encrypt_api_key, decrypt_api_key, mask_api_key
from backend.app.domain.models import User, UserApiKey
from backend.app.domain.schemas import (
    ApiKeyCreateRequest,
    ApiKeyResponse,
    ApiKeyTestRequest,
    ApiKeyTestResponse,
)

router = APIRouter(prefix="/api/settings", tags=["Settings & AI Keys"])


@router.get("/ai-keys", response_model=List[ApiKeyResponse])
async def get_user_api_keys(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns all configured AI providers for the current user with masked key hints.
    Plaintext keys are never returned.
    """
    stmt = select(UserApiKey).where(UserApiKey.user_id == current_user.id).order_by(UserApiKey.created_at.desc())
    result = await db.execute(stmt)
    keys = result.scalars().all()
    return [ApiKeyResponse.model_validate(k) for k in keys]


@router.post("/ai-keys", response_model=ApiKeyResponse, status_code=status.HTTP_201_CREATED)
async def save_user_api_key(
    req: ApiKeyCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Encrypts and securely stores or updates an AI API key for the current user.
    """
    provider = req.provider.lower().strip()
    if provider not in ["gemini", "grok", "custom"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provider must be 'gemini', 'grok', or 'custom'."
        )

    # If setting as active, deactivate other keys for this user
    if req.is_active:
        stmt_deactivate = (
            update(UserApiKey)
            .where(UserApiKey.user_id == current_user.id)
            .values(is_active=False)
        )
        await db.execute(stmt_deactivate)

    # Check if key config already exists for this provider
    stmt_existing = select(UserApiKey).where(
        UserApiKey.user_id == current_user.id,
        UserApiKey.provider == provider
    )
    result = await db.execute(stmt_existing)
    existing_key = result.scalar_one_or_none()

    encrypted = encrypt_api_key(req.api_key)
    hint = mask_api_key(req.api_key, is_plain=True)

    default_models = {
        "gemini": "gemini-3.5-flash-lite",
        "grok": "grok-2-latest",
        "custom": "gpt-4o-mini"
    }
    model_name = req.model_name or (existing_key.model_name if existing_key else default_models.get(provider, "default"))
    base_url = req.base_url or (existing_key.base_url if existing_key else ("https://api.x.ai/v1" if provider == "grok" else None))

    if existing_key:
        existing_key.encrypted_key = encrypted
        existing_key.key_hint = hint
        existing_key.base_url = base_url
        existing_key.model_name = model_name
        existing_key.is_active = req.is_active
        await db.commit()
        await db.refresh(existing_key)
        return ApiKeyResponse.model_validate(existing_key)

    new_key = UserApiKey(
        user_id=current_user.id,
        provider=provider,
        encrypted_key=encrypted,
        key_hint=hint,
        base_url=base_url,
        model_name=model_name,
        is_active=req.is_active
    )
    db.add(new_key)
    await db.commit()
    await db.refresh(new_key)
    return ApiKeyResponse.model_validate(new_key)


@router.put("/ai-keys/{provider}/activate", response_model=ApiKeyResponse)
async def activate_user_api_key(
    provider: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Sets a specific configured provider as the active engine for the user.
    """
    provider = provider.lower().strip()
    stmt = select(UserApiKey).where(
        UserApiKey.user_id == current_user.id,
        UserApiKey.provider == provider
    )
    result = await db.execute(stmt)
    key_obj = result.scalar_one_or_none()

    if not key_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No API key configured for provider '{provider}'."
        )

    # Deactivate all others
    stmt_deactivate = (
        update(UserApiKey)
        .where(UserApiKey.user_id == current_user.id)
        .values(is_active=False)
    )
    await db.execute(stmt_deactivate)

    key_obj.is_active = True
    await db.commit()
    await db.refresh(key_obj)
    return ApiKeyResponse.model_validate(key_obj)


@router.delete("/ai-keys/{provider}", status_code=status.HTTP_200_OK)
async def delete_user_api_key(
    provider: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Permanently deletes a saved API key config for a provider.
    """
    provider = provider.lower().strip()
    stmt = select(UserApiKey).where(
        UserApiKey.user_id == current_user.id,
        UserApiKey.provider == provider
    )
    result = await db.execute(stmt)
    key_obj = result.scalar_one_or_none()

    if not key_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No API key configured for provider '{provider}'."
        )

    await db.delete(key_obj)
    await db.commit()
    return {"message": f"API key for '{provider}' deleted successfully.", "provider": provider}


@router.post("/ai-keys/test", response_model=ApiKeyTestResponse)
async def test_ai_key_connectivity(
    req: ApiKeyTestRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Tests live connectivity and credential validity for Gemini, Grok, or Custom OpenAI endpoints.
    """
    provider = req.provider.lower().strip()
    plain_key = req.api_key

    # If no plain key provided in test payload, try to load and decrypt saved key
    if not plain_key:
        stmt = select(UserApiKey).where(
            UserApiKey.user_id == current_user.id,
            UserApiKey.provider == provider
        )
        result = await db.execute(stmt)
        saved = result.scalar_one_or_none()
        if not saved:
            return ApiKeyTestResponse(
                success=False,
                message=f"No API key provided and no saved key found for '{provider}'.",
                provider=provider
            )
        try:
            plain_key = decrypt_api_key(saved.encrypted_key)
            if not req.base_url and saved.base_url:
                req.base_url = saved.base_url
            if not req.model_name and saved.model_name:
                req.model_name = saved.model_name
        except Exception as e:
            return ApiKeyTestResponse(
                success=False,
                message=f"Failed to decrypt stored key: {str(e)}",
                provider=provider
            )

    start_time = time.time()

    # Provider 1: Google Gemini
    if provider == "gemini":
        model_name = req.model_name or "gemini-3.5-flash-lite"
        test_candidates = [
            model_name,
            "gemini-3.5-flash-lite",
            "gemini-2.5-flash-lite",
            "gemini-flash-latest",
            "gemini-flash-lite-latest",
        ]
        candidates_to_try = []
        for m in test_candidates:
            if m and m not in candidates_to_try:
                candidates_to_try.append(m)

        client = genai.Client(api_key=plain_key.strip())
        last_error = None
        for m in candidates_to_try:
            try:
                res = client.models.generate_content(
                    model=m,
                    contents="Ping. Reply with 'OK'."
                )
                latency_ms = int((time.time() - start_time) * 1000)
                if res.text:
                    note = f" (fallback to {m})" if m != model_name else ""
                    return ApiKeyTestResponse(
                        success=True,
                        message=f"Connection successful!{note} Gemini response: {res.text.strip()[:60]}",
                        latency_ms=latency_ms,
                        provider=provider,
                        model_tested=m
                    )
                else:
                    return ApiKeyTestResponse(
                        success=False,
                        message="Gemini responded with empty content.",
                        latency_ms=latency_ms,
                        provider=provider,
                        model_tested=m
                    )
            except Exception as e:
                last_error = e
                if "NOT_FOUND" in str(e) or "404" in str(e) or "no longer available" in str(e):
                    continue
                latency_ms = int((time.time() - start_time) * 1000)
                return ApiKeyTestResponse(
                    success=False,
                    message=f"Gemini API Error ({m}): {str(e)}",
                    latency_ms=latency_ms,
                    provider=provider,
                    model_tested=m
                )

        latency_ms = int((time.time() - start_time) * 1000)
        return ApiKeyTestResponse(
            success=False,
            message=f"Gemini API Error: {str(last_error)}",
            latency_ms=latency_ms,
            provider=provider,
            model_tested=model_name
        )

    # Provider 2: xAI Grok (OpenAI-compatible)
    elif provider == "grok":
        base_url = (req.base_url or "https://api.x.ai/v1").rstrip("/")
        model_name = req.model_name or "grok-2-latest"
        endpoint = f"{base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {plain_key.strip()}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model_name,
            "messages": [{"role": "user", "content": "Ping. Reply with OK."}],
            "max_tokens": 10
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(endpoint, json=payload, headers=headers)
                latency_ms = int((time.time() - start_time) * 1000)
                if res.status_code == 200:
                    data = res.json()
                    content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
                    return ApiKeyTestResponse(
                        success=True,
                        message=f"Grok connected successfully! Response: {content.strip()[:60]}",
                        latency_ms=latency_ms,
                        provider=provider,
                        model_tested=model_name
                    )
                else:
                    return ApiKeyTestResponse(
                        success=False,
                        message=f"xAI Grok HTTP {res.status_code}: {res.text[:120]}",
                        latency_ms=latency_ms,
                        provider=provider,
                        model_tested=model_name
                    )
        except Exception as e:
            latency_ms = int((time.time() - start_time) * 1000)
            return ApiKeyTestResponse(
                success=False,
                message=f"Grok Connection Error: {str(e)}",
                latency_ms=latency_ms,
                provider=provider,
                model_tested=model_name
            )

    # Provider 3: Custom / OpenAI-Compatible (Ollama, DeepSeek, vLLM, OpenAI)
    elif provider == "custom":
        if not req.base_url:
            return ApiKeyTestResponse(
                success=False,
                message="Base URL is required for custom endpoints (e.g. 'https://api.openai.com/v1' or 'http://localhost:11434/v1').",
                provider=provider
            )
        base_url = req.base_url.rstrip("/")
        model_name = req.model_name or "gpt-4o-mini"
        endpoint = f"{base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {plain_key.strip()}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model_name,
            "messages": [{"role": "user", "content": "Ping. Reply with OK."}],
            "max_tokens": 10
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(endpoint, json=payload, headers=headers)
                latency_ms = int((time.time() - start_time) * 1000)
                if res.status_code == 200:
                    data = res.json()
                    content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
                    return ApiKeyTestResponse(
                        success=True,
                        message=f"Custom endpoint connected successfully! Response: {content.strip()[:60]}",
                        latency_ms=latency_ms,
                        provider=provider,
                        model_tested=model_name
                    )
                else:
                    return ApiKeyTestResponse(
                        success=False,
                        message=f"Endpoint HTTP {res.status_code}: {res.text[:120]}",
                        latency_ms=latency_ms,
                        provider=provider,
                        model_tested=model_name
                    )
        except Exception as e:
            latency_ms = int((time.time() - start_time) * 1000)
            return ApiKeyTestResponse(
                success=False,
                message=f"Custom Endpoint Error: {str(e)}",
                latency_ms=latency_ms,
                provider=provider,
                model_tested=model_name
            )

    return ApiKeyTestResponse(
        success=False,
        message=f"Unsupported provider '{provider}'.",
        provider=provider
    )
