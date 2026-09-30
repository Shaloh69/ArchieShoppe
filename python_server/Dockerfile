# ── Stage 1: builder ──────────────────────────────────────────────────────────
FROM python:3.11-slim AS builder

WORKDIR /build

COPY requirements.txt .

# Install numpy first so torch/opencv don't upgrade it past 1.x — both are
# compiled against numpy 1.x and conflict with numpy 2.x if something else
# pulls it in first. torch/torchvision install from the CPU-only wheel index:
# the plain PyPI package bundles CUDA, which is both unusable (this host has
# no GPU) and multi-GB larger for no benefit — this is what actually made the
# old single-stage Dockerfile need a "multi-GB image" (Phase 6 §6.2).
RUN pip install --no-cache-dir --prefix=/install numpy==1.26.4 && \
    pip install --no-cache-dir --prefix=/install \
        torch==2.5.1+cpu \
        torchvision==0.20.1+cpu \
        --index-url https://download.pytorch.org/whl/cpu && \
    grep -v "^torch\|^numpy" requirements.txt > requirements_rest.txt && \
    pip install --no-cache-dir --prefix=/install -r requirements_rest.txt

# ── Stage 2: runtime — slim image, no compilers ───────────────────────────────
FROM python:3.11-slim

WORKDIR /app

# Runtime-only native libs:
#   libglib2.0-0  — OpenCV runtime dep
#   libgl1        — OpenCV headless still needs libGL.so.1
#   tesseract-ocr — OCR backend for pytesseract
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgl1 \
    tesseract-ocr \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /install /usr/local

COPY app/ ./app/

EXPOSE 8001

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8001}"]
