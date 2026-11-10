"""
camera_server/uploads.py
------------------------
Recordings survive a failed upload (2026-11-11, docs/decisions/camera-identity-by-usb-path.md "Uploads").

Measured live: an S-01 opening recorded 01:28:59-01:37:00; its upload reached the API at 01:37:02 during a network blip (the kiosk
PC's only link is a USB Wi-Fi adapter) and never completed, and main.py deleted the clip whatever the result: the recording was
lost. Now:
- HTTP 200: done, the local file is removed.
- A network failure (status 0) or a server error (5xx): the clip is kept in pending_uploads/ as "<openingId>__<seconds>.webm"
  and retried by retry_pending() (main.py runs it every PENDING_RETRY_SECONDS while connected) until it lands, or until it is
  GIVE_UP_HOURS old, when the API is told RECORDING_ERROR and the file is removed.
- Any other 4xx (the opening is unknown, or its recording was deleted): RECORDING_ERROR and the file is removed; retrying
  cannot help.
Everything that touches the network, the clock or the socket is passed in, so test_uploads.py runs without either.
"""

from __future__ import annotations

import logging
import os
import time
from typing import Callable, Optional

logger = logging.getLogger("uploads")

PENDING_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pending_uploads")
GIVE_UP_HOURS = 24
PENDING_RETRY_SECONDS = 120

Upload = Callable[[str, str, float], int]  # (opening_id, path, seconds) -> HTTP status, 0 on a network error
Send = Callable[[dict], None]


def retryable(status: int) -> bool:
    return status == 0 or status >= 500


def pending_name(opening_id: str, seconds: float) -> str:
    return f"{opening_id}__{int(round(seconds))}.webm"


def parse_pending(name: str) -> Optional[tuple[str, float]]:
    if not name.endswith(".webm") or "__" not in name:
        return None
    opening_id, _, secs = name[: -len(".webm")].rpartition("__")
    try:
        return opening_id, float(secs)
    except ValueError:
        return None


def settle(opening_id: str, path: str, seconds: float, upload: Upload, send: Send, pending_dir: str = PENDING_DIR) -> str:
    """Upload a finished clip. Returns 'uploaded', 'pending' or 'failed'."""
    status = upload(opening_id, path, seconds)
    if status == 200:
        _remove(path)
        logger.info("Recording %s uploaded (%.0f s)", opening_id, seconds)
        return "uploaded"
    if retryable(status):
        os.makedirs(pending_dir, exist_ok=True)
        dest = os.path.join(pending_dir, pending_name(opening_id, seconds))
        try:
            os.replace(path, dest)
        except OSError as e:
            logger.error("Recording %s: upload failed (HTTP %d) and the clip could not be kept: %s", opening_id, status, e)
            send({"type": "RECORDING_ERROR", "openingId": opening_id, "error": f"Upload failed (HTTP {status}) and the clip was lost"})
            return "failed"
        logger.warning("Recording %s: upload failed (HTTP %d); kept for retry at %s", opening_id, status, dest)
        return "pending"
    _remove(path)
    logger.warning("Recording %s refused by the API (HTTP %d)", opening_id, status)
    send({"type": "RECORDING_ERROR", "openingId": opening_id, "error": f"Upload refused (HTTP {status})"})
    return "failed"


def retry_pending(upload: Upload, send: Send, pending_dir: str = PENDING_DIR, now: Callable[[], float] = time.time) -> dict[str, str]:
    """Try every kept clip once. Returns {file name: 'uploaded' | 'pending' | 'failed' | 'gave-up'}."""
    out: dict[str, str] = {}
    if not os.path.isdir(pending_dir):
        return out
    for name in sorted(os.listdir(pending_dir)):
        parsed = parse_pending(name)
        if parsed is None:
            continue
        opening_id, seconds = parsed
        path = os.path.join(pending_dir, name)
        status = upload(opening_id, path, seconds)
        if status == 200:
            _remove(path)
            logger.info("Recording %s uploaded on retry", opening_id)
            out[name] = "uploaded"
        elif retryable(status):
            age_h = (now() - os.path.getmtime(path)) / 3600
            if age_h >= GIVE_UP_HOURS:
                _remove(path)
                send({"type": "RECORDING_ERROR", "openingId": opening_id, "error": f"Upload kept failing for {GIVE_UP_HOURS} h"})
                logger.error("Recording %s: gave up after %d h", opening_id, GIVE_UP_HOURS)
                out[name] = "gave-up"
            else:
                out[name] = "pending"
        else:
            _remove(path)
            send({"type": "RECORDING_ERROR", "openingId": opening_id, "error": f"Upload refused (HTTP {status})"})
            out[name] = "failed"
    return out


def _remove(path: str) -> None:
    try:
        os.remove(path)
    except OSError:
        pass
