from typing import List, Any, Tuple
from backend.app.core.config import settings


class GroundingValidatorService:
    @staticmethod
    def evaluate_retrieval_confidence(
        search_results: List[Any],
        threshold: float = settings.SIMILARITY_THRESHOLD,
        is_doc_targeted: bool = False,
        question: str = ""
    ) -> Tuple[bool, float, List[Any]]:
        """
        Evaluates whether the top retrieved chunks meet the retrieval confidence threshold.
        
        Logic:
        1. If no search results exist, returns False.
        2. If a specific document is targeted (is_doc_targeted=True) OR the user asks a broad summary/overview query,
           the retrieval confidence is validated as long as relevant chunks exist (effective threshold relaxes to 0.10).
        3. Otherwise (cross-document search across user's library), enforces standard similarity threshold (>= 0.38).

        Returns: (is_confident: bool, max_score: float, filtered_chunks: list)
        """
        if not search_results:
            return False, 0.0, []

        max_score = max(r.score for r in search_results)
        
        # Check if question is a summary or broad document query
        q_lower = question.lower()
        summary_keywords = [
            "summary", "summarize", "overview", "main points", "about",
            "describe", "explain", "key takeaways", "details", "content", "what is"
        ]
        is_summary = any(kw in q_lower for kw in summary_keywords)

        effective_threshold = threshold
        if is_doc_targeted or is_summary:
            effective_threshold = min(threshold, 0.10)

        # Filter chunks meeting effective threshold
        valid_chunks = [r for r in search_results if r.score >= effective_threshold]
        
        is_confident = (max_score >= effective_threshold) and (len(valid_chunks) > 0)
        return is_confident, max_score, valid_chunks
