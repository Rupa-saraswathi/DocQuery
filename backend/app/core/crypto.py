import base64
import hashlib
from typing import Optional
from cryptography.fernet import Fernet
from backend.app.core.config import settings


def _get_fernet() -> Fernet:
    """
    Derives a deterministic 32-byte URL-safe base64 Fernet key from settings.SECRET_KEY.
    """
    raw_hash = hashlib.sha256(settings.SECRET_KEY.encode()).digest()
    fernet_key = base64.urlsafe_b64encode(raw_hash)
    return Fernet(fernet_key)


def encrypt_api_key(plain_key: str) -> str:
    """
    Encrypts a plaintext API key using Fernet (AES-128-CBC with HMAC-SHA256).
    """
    if not plain_key:
        return ""
    fernet = _get_fernet()
    encrypted_bytes = fernet.encrypt(plain_key.strip().encode("utf-8"))
    return encrypted_bytes.decode("utf-8")


def decrypt_api_key(encrypted_key: str) -> str:
    """
    Decrypts an encrypted API key ciphertext back to plaintext.
    """
    if not encrypted_key:
        return ""
    try:
        fernet = _get_fernet()
        decrypted_bytes = fernet.decrypt(encrypted_key.encode("utf-8"))
        return decrypted_bytes.decode("utf-8")
    except Exception as e:
        raise ValueError(f"Failed to decrypt API key: {str(e)}")


def mask_api_key(plain_or_encrypted_key: str, is_plain: bool = True) -> str:
    """
    Returns a safe masked hint for the UI (e.g. '••••••••9xYz' or 'sk-••••••••1234').
    """
    if not plain_or_encrypted_key:
        return ""
    
    key_str = plain_or_encrypted_key if is_plain else decrypt_api_key(plain_or_encrypted_key)
    if not key_str:
        return ""

    if len(key_str) <= 8:
        return "••••" + key_str[-2:]
    
    prefix = ""
    if key_str.startswith("sk-"):
        prefix = "sk-"
        suffix = key_str[-4:]
        return f"{prefix}••••••••{suffix}"
    elif key_str.startswith("AIza"):
        prefix = "AIza"
        suffix = key_str[-4:]
        return f"{prefix}••••••••{suffix}"
    elif key_str.startswith("xai-"):
        prefix = "xai-"
        suffix = key_str[-4:]
        return f"{prefix}••••••••{suffix}"
    
    return f"••••••••{key_str[-4:]}"
