from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.core.config import get_settings
from app.core.rate_limit import limit_scanner
from app.schemas import ScannerAnalyzeResponse, ScannerLabelParseRequest
from app.services.scanner_service import (
    ALLOWED_IMAGE_TYPES,
    ScannerValidationError,
    analyze_material_image,
    parse_resin_and_label_hints,
)

router = APIRouter(prefix="/scanner", tags=["Material Scanner"])

UPLOAD_CHUNK_SIZE = 256 * 1024  # 256 KB streaming read cap


@router.post(
    "/analyze",
    response_model=ScannerAnalyzeResponse,
    dependencies=[Depends(limit_scanner)],
    summary="Validate uploaded material photo and run vision screening if configured",
)
async def analyze_image(file: UploadFile = File(...)) -> dict:
    settings = get_settings()
    normalized_mime = (file.content_type or "application/octet-stream").split(";")[0].strip().lower()
    if normalized_mime not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported image media type '{normalized_mime}'. Allowed formats: JPEG, PNG, WEBP, GIF.",
        )

    max_bytes = settings.scanner_max_upload_mb * 1024 * 1024
    chunks: list[bytes] = []
    total_bytes = 0
    while True:
        chunk = await file.read(UPLOAD_CHUNK_SIZE)
        if not chunk:
            break
        total_bytes += len(chunk)
        if total_bytes > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds maximum allowed size of {settings.scanner_max_upload_mb} MB.",
            )
        chunks.append(chunk)

    raw = b"".join(chunks)
    try:
        return await analyze_material_image(
            filename=file.filename or "upload.jpg",
            content_type=normalized_mime,
            raw_bytes=raw,
        )
    except ScannerValidationError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc


@router.post(
    "/parse-label",
    dependencies=[Depends(limit_scanner)],
    summary="Parse printed/OCR packaging label text for ASTM D7611 resin code candidates (offline)",
)
def parse_label_text(payload: ScannerLabelParseRequest) -> dict:
    return parse_resin_and_label_hints(payload.label_text)
