import io
from typing import List, Dict, Any, Tuple
import pymupdf as fitz


class DocumentPageInfo:
    def __init__(self, page_number: int, text: str, char_count: int):
        self.page_number = page_number
        self.text = text
        self.char_count = char_count


class DocumentParserService:
    @staticmethod
    def parse_pdf_bytes(pdf_bytes: bytes) -> Tuple[List[DocumentPageInfo], int]:
        """
        Parses raw PDF bytes with PyMuPDF, preserving 1-indexed page numbers.
        Returns a list of DocumentPageInfo objects and the total page count.
        """
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        pages: List[DocumentPageInfo] = []
        total_pages = len(doc)

        for page_idx in range(total_pages):
            page = doc[page_idx]
            page_num = page_idx + 1
            extracted_text = page.get_text("text").strip()
            
            # Even if empty or scanned, keep record
            pages.append(
                DocumentPageInfo(
                    page_number=page_num,
                    text=extracted_text,
                    char_count=len(extracted_text)
                )
            )

        doc.close()
        return pages, total_pages
