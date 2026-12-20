import base64
import io
import json
import warnings

import httpx
from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.core.logging import logger

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
EXPECTED_MIME_BY_FORMAT = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
    "GIF": "image/gif",
}
EPISTEMIC_LIMITATION = (
    "A photograph cannot establish exact chemical composition, polymer grade, additive/plasticizer package, "
    "brominated flame retardants, or metal alloy stoichiometry. Analytical verification (FTIR, NIR, XRF, or DSC) "
    "is required before selecting any chemical or thermal transformation pathway."
)


class ScannerValidationError(ValueError):
    """Sanitized scanner validation failure with explicit HTTP status code."""

    def __init__(self, message: str, *, status_code: int = 422) -> None:
        super().__init__(message)
        self.status_code = status_code


def _sanitize_filename(filename: str) -> str:
    base = filename.replace("\\", "/").split("/")[-1].strip()
    return (base or "upload")[:120]


async def analyze_material_image(
    *,
    filename: str,
    content_type: str,
    raw_bytes: bytes,
) -> dict:
    """Validate uploaded image (MIME, actual format, size, decompression limits) and screen if configured."""
    settings = get_settings()
    max_bytes = settings.scanner_max_upload_mb * 1024 * 1024
    normalized_mime = content_type.split(";")[0].strip().lower()
    safe_name = _sanitize_filename(filename)

    if normalized_mime not in ALLOWED_IMAGE_TYPES:
        raise ScannerValidationError(
            f"Unsupported image media type '{normalized_mime or 'unknown'}'. Allowed formats: JPEG, PNG, WEBP, GIF.",
            status_code=422,
        )
    if len(raw_bytes) == 0:
        raise ScannerValidationError("Uploaded file is empty.", status_code=422)
    if len(raw_bytes) > max_bytes:
        raise ScannerValidationError(
            f"File exceeds maximum allowed size of {settings.scanner_max_upload_mb} MB.",
            status_code=413,
        )

    previous_max_pixels = Image.MAX_IMAGE_PIXELS
    Image.MAX_IMAGE_PIXELS = settings.scanner_max_image_pixels
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw_bytes)) as img:
                width, height = img.size
                pil_format = (img.format or "UNKNOWN").upper()
                if width <= 0 or height <= 0 or (width * height) > settings.scanner_max_image_pixels:
                    raise ScannerValidationError(
                        "Image resolution exceeds maximum safe pixel limits.",
                        status_code=422,
                    )
                img.verify()
    except ScannerValidationError:
        raise
    except (Image.DecompressionBombWarning, Image.DecompressionBombError) as exc:
        logger.warning("Scanner rejected oversized pixel decompression image: %s", type(exc).__name__)
        raise ScannerValidationError(
            "Image resolution exceeds maximum safe pixel limits (decompression bomb protection).",
            status_code=422,
        ) from exc
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        logger.warning("Scanner rejected unreadable/corrupt upload: %s", type(exc).__name__)
        raise ScannerValidationError(
            "Uploaded file is not a valid readable image.",
            status_code=422,
        ) from exc
    finally:
        Image.MAX_IMAGE_PIXELS = previous_max_pixels

    expected_mime = EXPECTED_MIME_BY_FORMAT.get(pil_format)
    if not expected_mime:
        raise ScannerValidationError(
            "Decoded image format is not supported. Allowed formats: JPEG, PNG, WEBP, GIF.",
            status_code=422,
        )
    if expected_mime != normalized_mime:
        raise ScannerValidationError(
            f"Image content ({pil_format}) does not match declared media type '{normalized_mime}'.",
            status_code=422,
        )

    dimensions = {"width": width, "height": height, "format": pil_format}

    if not settings.is_vision_configured:
        return {
            "provider_configured": False,
            "provider_name": "none",
            "available": False,
            "filename": safe_name,
            "content_type": normalized_mime,
            "file_size_bytes": len(raw_bytes),
            "image_dimensions": dimensions,
            "identification_result": None,
            "epistemic_limitation": EPISTEMIC_LIMITATION,
            "manual_search_suggested": True,
            "suggested_categories": [
                "plastics-polymers",
                "metals-alloys",
                "glass-ceramics",
                "paper-cardboard",
                "batteries-ewaste",
            ],
            "message": (
                "No vision provider is configured (VISION_PROVIDER=none). Image validated successfully, "
                "but automated visual material screening is unavailable. Use Manual Material Search in the Explorer."
            ),
        }

    b64 = base64.b64encode(raw_bytes).decode("ascii")
    prompt = (
        "Inspect this image of an object/material. Provide ONLY a cautious, tentative visual class assessment as JSON "
        "with keys: suspected_material_name, suspected_category, visual_cues (list), confidence (low|moderate), "
        "and verification_steps (list). NEVER claim certainty of chemical composition or exact polymer/alloy grade."
    )
    base_url = settings.vision_base_url.rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {settings.vision_api_key}"},
                json={
                    "model": settings.vision_model,
                    "temperature": 0.1,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": prompt},
                                {"type": "image_url", "image_url": {"url": f"data:{normalized_mime};base64,{b64}"}},
                            ],
                        }
                    ],
                },
            )
            resp.raise_for_status()
            parsed = json.loads(resp.json()["choices"][0]["message"]["content"])
            return {
                "provider_configured": True,
                "provider_name": f"{settings.vision_provider}:{settings.vision_model}",
                "available": True,
                "filename": safe_name,
                "content_type": normalized_mime,
                "file_size_bytes": len(raw_bytes),
                "image_dimensions": dimensions,
                "identification_result": parsed,
                "epistemic_limitation": EPISTEMIC_LIMITATION,
                "manual_search_suggested": True,
                "suggested_categories": [parsed.get("suspected_category", "plastics-polymers")],
                "message": "Tentative visual assessment returned. Verify chemical identity analytically before processing.",
            }
    except Exception as exc:
        logger.warning("Configured vision provider failed gracefully: %s", type(exc).__name__)
        return {
            "provider_configured": True,
            "provider_name": f"{settings.vision_provider}:{settings.vision_model}",
            "available": False,
            "filename": safe_name,
            "content_type": normalized_mime,
            "file_size_bytes": len(raw_bytes),
            "image_dimensions": dimensions,
            "identification_result": None,
            "epistemic_limitation": EPISTEMIC_LIMITATION,
            "manual_search_suggested": True,
            "suggested_categories": ["plastics-polymers", "metals-alloys"],
            "message": "Configured vision provider is currently unavailable. Please search materials manually.",
        }
