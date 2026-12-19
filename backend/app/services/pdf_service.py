import io
import logging
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)


def validate_and_extract_pdf(file_bytes: bytes, max_size_bytes: int) -> str:
    """Validate PDF bytes and extract text using PyMuPDF with pdfplumber fallback."""
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if len(file_bytes) > max_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {max_size_bytes // (1024 * 1024)} MB.",
        )

    if not file_bytes[:5].startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Please upload a valid PDF document.",
        )

    text_chunks: list[str] = []

    try:
        import fitz  # PyMuPDF

        with fitz.open(stream=file_bytes, filetype="pdf") as doc:
            if doc.page_count == 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="PDF contains no pages.",
                )
            for page in doc:
                text_chunks.append(page.get_text("text"))
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning("PyMuPDF failed (%s), trying pdfplumber fallback", exc)
        try:
            import pdfplumber

            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for page in pdf.pages:
                    extracted = page.extract_text() or ""
                    text_chunks.append(extracted)
        except Exception as fallback_exc:
            logger.error("PDF extraction failed: %s", fallback_exc)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not parse PDF. The file may be corrupted or encrypted.",
            )

    full_text = "\n".join(chunk.strip() for chunk in text_chunks if chunk and chunk.strip()).strip()
    if len(full_text) < 40:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Could not extract enough readable text from this PDF. "
                "Please upload a text-based PDF rather than a scanned image."
            ),
        )

    return full_text
