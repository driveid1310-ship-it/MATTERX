from fastapi import APIRouter, File, HTTPException, UploadFile, status

from app.schemas import ScannerAnalyzeResponse
from app.services.scanner_service import analyze_material_image

router = APIRouter(prefix="/scanner", tags=["Material Scanner"])


@router.post("/analyze", response_model=ScannerAnalyzeResponse, summary="Validate uploaded material photo and run vision screening if configured")
async def analyze_image(file: UploadFile = File(...)) -> dict:
    raw = await file.read()
    try:
        return await analyze_material_image(
            filename=file.filename or "upload.jpg",
            content_type=file.content_type or "application/octet-stream",
            raw_bytes=raw,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
