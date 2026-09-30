import logging
import secrets

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .routers import verification

logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)

app = FastAPI(
    title=settings.app_name,
    description=(
        "AI-powered item verification for UniThrift kiosk. "
        "Compares seller listing photos with kiosk camera captures "
        "to verify item condition before releasing buyer payments."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def api_key_auth(request: Request, call_next):
    """Require X-API-Key header for all /api/v1/* endpoints.

    Found while testing this port for real (a plain curl with no key, not a
    code read): raising HTTPException from inside @app.middleware("http")
    does NOT produce a 401 — Starlette's BaseHTTPMiddleware can't convert an
    exception raised in dispatch into a response the way it can from a route
    handler, so it fell through as an unhandled exception and Starlette's own
    error middleware turned it into a 500. Pre-existing bug (this middleware
    predates this port); still correctly BLOCKED the request either way,
    since `call_next` was never reached, but with the wrong status and no
    useful body. Returning the response directly, not raising, is what
    actually works from this specific hook point.
    """
    if request.url.path.startswith("/api/v1/"):
        key = request.headers.get("X-API-Key")
        # secrets.compare_digest, not `!=`: a length/short-circuit timing
        # difference on a plain string comparison is a real side channel for a
        # secret like this — same class of fix already applied to the PayMongo
        # webhook HMAC and the /ws/camera shared secret on the Node side.
        if not key or not secrets.compare_digest(key, settings.api_key):
            return JSONResponse(status_code=401, content={"detail": "Invalid or missing X-API-Key"})
    return await call_next(request)


@app.on_event("startup")
async def _warm_v2():
    # v2's models (DINOv2, CLIP, ISNet) take minutes to load on a CPU-only
    # host; load them in the background at startup so the first real
    # placement/return check after a restart isn't the one that pays for it.
    if settings.pipeline_version == "v2":
        import threading

        from .v2.verifier import warm

        threading.Thread(target=warm, name="v2-warm", daemon=True).start()


app.include_router(verification.router, prefix="/api/v1", tags=["verification"])


@app.get("/")
async def root():
    return {
        "service": settings.app_name,
        "version": "1.0.0",
        "docs": "/docs",
        "verify_endpoint": "/api/v1/verify",
        "health_endpoint": "/api/v1/health",
    }
