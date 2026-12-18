import base64
import io
import json

import httpx
from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.core.logging import logger

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
EPISTEMIC_LIMITATION = (
    "A photograph cannot establish exact chemical composition, polymer grade, additive/plasticizer package, "
    "brominated flame retardants, or metal alloy stoichiometry. Analytical verification (FTIR, NIR, XRF, or DSC) "
    "is required before selecting any chemical or thermal transformation pathway."
)


async def analyze_material_image(
    *,
    filename: str,
    content_type: str,
    raw_bytes: bytes,
) -> dict:
    """Validate uploaded image and invoke vision model only if configured."""
    settings = get_settings()
    max_bytes = settings.scanner_max_upload_mb * 1024 * 1024

    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ValueError(
            f"Unsupported image media type '{content_type}'. Allowed formats: JPEG, PNG, WEBP, GIF."
        )
    if len(raw_bytes) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > max_bytes:
        raise ValueError(
            f"File exceeds maximum allowed size of {settings.scanner_max_upload_mb} MB."
        )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            width, height = img.size
            pil_format = (img.format or "UNKNOWN").upper()
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError(f"Uploaded file is not a valid readable image: {exc}") from exc

    dimensions = {"width": width, "height": height, "format": pil_format}

    if not settings.is_vision_configured:
        return {
            "provider_configured": False,
            "provider_name": "none",
            "available": False,
            "filename": filename,
            "content_type": content_type,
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
                                {"type": "image_url", "image_url": {"url": f"data:{content_type};base64,{b64}"}},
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
                "filename": filename,
                "content_type": content_type,
                "file_size_bytes": len(raw_bytes),
                "image_dimensions": dimensions,
                "identification_result": parsed,
                "epistemic_limitation": EPISTEMIC_LIMITATION,
                "manual_search_suggested": True,
                "suggested_categories": [parsed.get("suspected_category", "plastics-polymers")],
                "message": "Tentative visual assessment returned. Verify chemical identity analytically before processing.",
            }
    except Exception as exc:
        logger.warning("Configured vision provider failed gracefully: %s", exc)
        return {
            "provider_configured": True,
            "provider_name": f"{settings.vision_provider}:{settings.vision_model}",
            "available": False,
            "filename": filename,
            "content_type": content_type,
            "file_size_bytes": len(raw_bytes),
            "image_dimensions": dimensions,
            "identification_result": None,
            "epistemic_limitation": EPISTEMIC_LIMITATION,
            "manual_search_suggested": True,
            "suggested_categories": ["plastics-polymers", "metals-alloys"],
            "message": f"Configured vision provider failed ({exc}). Please search materials manually.",
        }
