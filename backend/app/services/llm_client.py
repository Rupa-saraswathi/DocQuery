import os
import json
import httpx
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from google import genai

from backend.app.core.config import settings
from backend.app.core.crypto import decrypt_api_key
from backend.app.domain.models import UserApiKey


class LLMDispatcher:
    @staticmethod
    async def get_active_user_key(user_id: str, db: AsyncSession) -> Optional[UserApiKey]:
        """Fetch the active configured API key for a user."""
        stmt = select(UserApiKey).where(
            UserApiKey.user_id == user_id,
            UserApiKey.is_active == True
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def generate_text(
        prompt: str,
        user_id: Optional[str] = None,
        db: Optional[AsyncSession] = None,
        system_prompt: Optional[str] = None
    ) -> str:
        """
        Dispatches prompt to user's active configured LLM (Gemini, Grok, or Custom OpenAI-compatible),
        falling back to environment GEMINI_API_KEY if no user key is active.
        """
        active_key: Optional[UserApiKey] = None
        if user_id and db:
            active_key = await LLMDispatcher.get_active_user_key(user_id, db)

        # 1. User has configured an active key
        if active_key:
            provider = active_key.provider.lower()
            try:
                decrypted_key = decrypt_api_key(active_key.encrypted_key)
            except Exception as e:
                return f"[Encryption Error: Unable to decrypt stored {provider} API key: {str(e)}]"

            # Provider: Gemini
            if provider == "gemini":
                model_name = active_key.model_name or settings.GEMINI_MODEL
                fallback_candidates = [
                    model_name,
                    "gemini-3.5-flash-lite",
                    "gemini-2.5-flash-lite",
                    "gemini-flash-latest",
                    "gemini-flash-lite-latest",
                ]
                # Filter duplicates preserving order
                candidates_to_try = []
                for m in fallback_candidates:
                    if m and m not in candidates_to_try:
                        candidates_to_try.append(m)

                client = genai.Client(api_key=decrypted_key)
                last_error = None
                for target_model in candidates_to_try:
                    try:
                        res = client.models.generate_content(
                            model=target_model,
                            contents=prompt
                        )
                        return res.text or "No content generated."
                    except Exception as e:
                        last_error = e
                        if "NOT_FOUND" in str(e) or "404" in str(e) or "no longer available" in str(e):
                            continue
                        return f"Gemini Error ({target_model}): {str(e)}"
                return f"Gemini Error ({model_name}): {str(last_error)}"

            # Provider: Grok (xAI)
            elif provider == "grok":
                base_url = (active_key.base_url or "https://api.x.ai/v1").rstrip("/")
                model_name = active_key.model_name or "grok-2-latest"
                endpoint = f"{base_url}/chat/completions"
                headers = {
                    "Authorization": f"Bearer {decrypted_key}",
                    "Content-Type": "application/json"
                }
                messages = []
                if system_prompt:
                    messages.append({"role": "system", "content": system_prompt})
                messages.append({"role": "user", "content": prompt})

                try:
                    async with httpx.AsyncClient(timeout=30.0) as client:
                        res = await client.post(endpoint, json={"model": model_name, "messages": messages}, headers=headers)
                        if res.status_code == 200:
                            data = res.json()
                            return data.get("choices", [{}])[0].get("message", {}).get("content", "")
                        else:
                            return f"xAI Grok HTTP {res.status_code}: {res.text[:200]}"
                except Exception as e:
                    return f"Grok Error ({model_name}): {str(e)}"

            # Provider: Custom / Self-Hosted OpenAI-Compatible
            elif provider == "custom":
                base_url = (active_key.base_url or "http://localhost:11434/v1").rstrip("/")
                model_name = active_key.model_name or "gpt-4o-mini"
                endpoint = f"{base_url}/chat/completions"
                headers = {
                    "Authorization": f"Bearer {decrypted_key}",
                    "Content-Type": "application/json"
                }
                messages = []
                if system_prompt:
                    messages.append({"role": "system", "content": system_prompt})
                messages.append({"role": "user", "content": prompt})

                try:
                    async with httpx.AsyncClient(timeout=30.0) as client:
                        res = await client.post(endpoint, json={"model": model_name, "messages": messages}, headers=headers)
                        if res.status_code == 200:
                            data = res.json()
                            return data.get("choices", [{}])[0].get("message", {}).get("content", "")
                        else:
                            return f"Custom Endpoint HTTP {res.status_code}: {res.text[:200]}"
                except Exception as e:
                    return f"Custom Endpoint Error ({model_name}): {str(e)}"

        # 2. Fallback to System / Environment Gemini Key
        system_gemini_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        if system_gemini_key:
            client = genai.Client(api_key=system_gemini_key)
            candidates_to_try = [
                settings.GEMINI_MODEL,
                "gemini-3.5-flash-lite",
                "gemini-2.5-flash-lite",
                "gemini-flash-latest",
                "gemini-flash-lite-latest",
            ]
            last_err = None
            for m in candidates_to_try:
                if not m:
                    continue
                try:
                    res = client.models.generate_content(
                        model=m,
                        contents=prompt
                    )
                    return res.text or "No content generated."
                except Exception as e:
                    last_err = e
                    if "NOT_FOUND" in str(e) or "404" in str(e) or "no longer available" in str(e):
                        continue
                    return f"System Gemini Error ({m}): {str(e)}"
            return f"System Gemini Error: {str(last_err)}"

        # 3. Offline Mode Indicator
        return (
            "**[Offline Mode / API Key Required]**\n"
            "Retrieved matching source pages successfully, but no active AI API key was found.\n\n"
            "💡 **To get live synthesized answers:** Click **⚙️ Settings** in the top bar and add your **Gemini**, **xAI Grok**, or **Custom OpenAI** API key."
        )
