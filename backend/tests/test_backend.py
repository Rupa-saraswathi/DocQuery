import pytest
from backend.app.core.security import get_password_hash, verify_password, create_access_token, decode_access_token
from backend.app.services.chunker import SemanticChunkerService
from backend.app.services.validator import GroundingValidatorService


def test_password_hashing():
    password = "SuperSecretPassword123!"
    hashed = get_password_hash(password)
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_token_generation_and_decoding():
    user_id = "user-12345"
    token = create_access_token(subject=user_id, extra_claims={"email": "test@docquery.com"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload.get("sub") == user_id
    assert payload.get("email") == "test@docquery.com"


def test_semantic_chunker():
    chunker = SemanticChunkerService(chunk_size=10, overlap=2)
    sample_text = "This is a test paragraph with multiple words to verify the recursive semantic chunking functionality of DocQuery."
    chunks = chunker.split_page_text(sample_text, page_number=1)
    assert len(chunks) > 0
    assert chunks[0].page_number == 1
    assert chunks[0].chunk_index == 1
    assert len(chunks[0].text) > 0


class MockSearchResult:
    def __init__(self, score):
        self.score = score


def test_grounding_validator_confidence_gating():
    validator = GroundingValidatorService()
    
    # Cross-document search with low score (0.05) -> Refusal
    very_low_scores = [MockSearchResult(0.05), MockSearchResult(0.08)]
    is_conf, max_score, valid = validator.evaluate_retrieval_confidence(very_low_scores, threshold=0.38)
    assert is_conf is False
    assert max_score == 0.08
    assert len(valid) == 0

    # Above threshold (0.38) -> Confident
    high_scores = [MockSearchResult(0.68), MockSearchResult(0.42), MockSearchResult(0.30)]
    is_conf, max_score, valid = validator.evaluate_retrieval_confidence(high_scores, threshold=0.38)
    assert is_conf is True
    assert max_score == 0.68
    assert len(valid) == 2

    # Targeted document search with broad summary request -> Confident
    summary_scores = [MockSearchResult(0.12), MockSearchResult(0.18)]
    is_conf, max_score, valid = validator.evaluate_retrieval_confidence(
        summary_scores,
        threshold=0.38,
        is_doc_targeted=True,
        question="Give me the summary of cover letter"
    )
    assert is_conf is True
    assert max_score == 0.18
    assert len(valid) == 2


def test_crypto_encryption_and_masking():
    from backend.app.core.crypto import encrypt_api_key, decrypt_api_key, mask_api_key
    
    raw_key = "sk-ant-api03-1234567890abcdefghijklmnopqrstuvwxyz"
    encrypted = encrypt_api_key(raw_key)
    assert encrypted != raw_key
    
    decrypted = decrypt_api_key(encrypted)
    assert decrypted == raw_key
    
    masked = mask_api_key(raw_key, is_plain=True)
    assert "sk-••••••••" in masked or "••••" in masked
    assert raw_key not in masked


def test_similarity_threshold_configuration():
    from backend.app.core.config import settings
    assert settings.SIMILARITY_THRESHOLD == 0.38


def test_file_response_inline_header():
    from fastapi.responses import FileResponse
    response = FileResponse(path="backend/app/core/config.py", media_type="application/pdf")
    assert response.media_type == "application/pdf"
    assert response.headers.get("content-disposition") is None



