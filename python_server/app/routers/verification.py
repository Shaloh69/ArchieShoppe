"""
API routes for UniThrift item verification.

Endpoints:
    POST /verify           - Compare placement image vs return image
    POST /extract-features - Pre-extract features from a listing image
    GET  /progress/{id}    - Poll a running v2 verify's stage/fraction (v2 only)
    GET  /health           - Service health check
"""

import json
import logging
import os
import tempfile
import time

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

from ..comparison.hybrid import HybridVerifier
from ..config import settings
from ..models.schemas import (
    FeatureExtractionResponse,
    HealthResponse,
    StorableFeatures,
    VerificationResponse,
)

logger = logging.getLogger(__name__)
router = APIRouter()

verifier = HybridVerifier()
_v2 = None

# In-memory progress for running v2 verifies, keyed by the caller's progress_id.
# Ported from EngiRent (ML phase, 2026-09-25) — ignored entirely under the
# v1 default, ready for the kiosk to show a real progress bar instead of a
# spinner once v2 is turned on. Entries expire after 10 minutes.
_PROGRESS: dict[str, dict] = {}
_PROGRESS_TTL_S = 600.0


def _progress_start(pid: str, mode: str) -> None:
    now = time.monotonic()
    for k in [k for k, v in _PROGRESS.items() if now - v["_t0"] > _PROGRESS_TTL_S]:
        _PROGRESS.pop(k, None)
    _PROGRESS[pid] = {"_t0": now, "stage": "starting", "fraction": 0.0, "mode": mode, "done": False}


def _progress_set(pid: str, stage: str, frac: float) -> None:
    e = _PROGRESS.get(pid)
    if e is not None:
        e.update(stage=stage, fraction=round(float(frac), 3), done=frac >= 1.0)


def _item_verifier():
    """v1 or v2, per ML_PIPELINE_VERSION. v2 is imported only when selected, so
    a service without its extra dependencies (transformers/kornia/rembg) keeps
    running v1 without needing them installed."""
    global _v2
    if settings.pipeline_version == "v2":
        if _v2 is None:
            from ..v2.verifier import V2Verifier

            _v2 = V2Verifier()
        return _v2
    return verifier


async def _save_upload(file: UploadFile) -> str:
    """Save a single uploaded file to temp dir and return the path."""
    os.makedirs(settings.upload_dir, exist_ok=True)
    content = await file.read()
    suffix = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    tmp = tempfile.NamedTemporaryFile(dir=settings.upload_dir, suffix=suffix, delete=False)
    tmp.write(content)
    tmp.close()
    return tmp.name


def _cleanup(paths: list[str]):
    for p in paths:
        try:
            os.unlink(p)
        except OSError:
            pass


@router.get("/progress/{progress_id}")
async def verify_progress(progress_id: str):
    e = _PROGRESS.get(progress_id)
    if e is None:
        raise HTTPException(status_code=404, detail="unknown progress_id")
    return {
        "stage": e["stage"],
        "fraction": e["fraction"],
        "mode": e["mode"],
        "done": e["done"],
        "elapsed_seconds": round(time.monotonic() - e["_t0"], 1),
    }


@router.post("/verify", response_model=VerificationResponse)
async def verify_item(
    reference_image: UploadFile = File(..., description="Placement/listing image (reference)"),
    return_image: UploadFile = File(..., description="Return capture from kiosk camera"),
    attempt_number: int = Form(default=1, ge=1, le=10),
    reference_features: str | None = Form(
        default=None,
        description="JSON-encoded pre-extracted features from Item.mlFeatures (v1 only; skips ResNet50 re-extraction)",
    ),
    progress_id: str | None = Form(
        default=None,
        max_length=64,
        description="Optional caller-chosen id; while this verify runs (v2 only), GET /api/v1/progress/{progress_id} reports its stage.",
    ),
    mode: str = Form(
        default="fast",
        description=(
            "fast (default): a buyer/seller is waiting at the kiosk, so stages that "
            "don't fit the time budget are skipped and the result is marked degraded. "
            "full: a background re-run for a row awaiting admin review; every stage "
            "runs. Never call this with full from a request someone is watching."
        ),
    ),
):
    """
    Compare a placement image against the return capture.

    Decision thresholds:
    - >= 85%: APPROVED
    - 60-84%: PENDING (admin manual review)
    - < 60%:  RETRY or REJECTED
    """
    if mode not in ("fast", "full"):
        raise HTTPException(status_code=400, detail="mode must be 'fast' or 'full'")

    ref_path = ""
    ret_path = ""
    try:
        ref_path = await _save_upload(reference_image)
        ret_path = await _save_upload(return_image)

        parsed_features = json.loads(reference_features) if reference_features else None

        kwargs: dict = {"reference_features": parsed_features, "mode": mode}
        if progress_id and settings.pipeline_version == "v2":
            _progress_start(progress_id, mode)
            kwargs["progress"] = lambda stage, frac: _progress_set(progress_id, stage, frac)

        # Off the event loop: a full-mode v2 run can take up to
        # verify_full_budget_seconds (900s default), and inline would block
        # every other request on this service for that whole time.
        result = await run_in_threadpool(
            _item_verifier().verify,
            original_sources=[ref_path],
            kiosk_sources=[ret_path],
            attempt_number=attempt_number,
            **kwargs,
        )
        return VerificationResponse(**result)
    except Exception as e:
        logger.exception("Verification failed")
        raise HTTPException(status_code=500, detail=f"Verification error: {e}") from e
    finally:
        _cleanup([ref_path, ret_path])


@router.post("/extract-features", response_model=FeatureExtractionResponse)
async def extract_features(
    file: UploadFile = File(..., description="Item image to extract features from"),
):
    """
    Pre-extract features from a listing image.
    Store the result in Item.extractedFeatures for faster verification later.
    """
    path = ""
    try:
        path = await _save_upload(file)
        features = verifier.extract_reference_features([path])
        return FeatureExtractionResponse(
            image_count=features["image_count"],
            traditional_features_count=len(features["traditional"]),
            deep_features_count=len(features["deep"]),
            ocr_texts=features["ocr_texts"],
            features=StorableFeatures(
                traditional=features["traditional"],
                deep=features["deep"],
                ocr_texts=features["ocr_texts"],
                image_count=features["image_count"],
            ),
        )
    except Exception as e:
        logger.exception("Feature extraction failed")
        raise HTTPException(status_code=500, detail=f"Extraction error: {e}") from e
    finally:
        _cleanup([path])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy",
        service=settings.app_name,
        deep_learning_enabled=settings.enable_deep_learning,
        ocr_enabled=settings.enable_ocr,
    )
