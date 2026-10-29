"""
camera_server/camera_manager.py
--------------------------------
Detects all connected USB cameras and captures JPEG frames on demand.

Open only while capturing (changed 2026-10-29). This used to keep every camera's
VideoCapture open from startup. Measured on the kiosk PC: its six USB 2.0 cameras each
open fine one at a time, but with one stream running DirectShow refuses every other index
(also with MJPG at 640x480), so the server only ever saw 1 camera. The camera it held was
also then unavailable to the kiosk browser's own photo step (getUserMedia on the same
device), which showed "Camera unavailable" with the camera plugged in.

So: detection opens, reads one frame and releases each index; a capture opens its camera,
reads a few warm-up frames (auto-exposure), keeps the last, and releases it. One capture at
a time (the lock), so two never compete for USB bandwidth.
"""

import base64
import logging
import threading
import time
from dataclasses import dataclass
from typing import Optional

import cv2

from config import CAPTURE_WIDTH, CAPTURE_HEIGHT, JPEG_QUALITY

logger = logging.getLogger("camera_manager")

MAX_CAMERAS = 10  # scan indices 0..9
WARMUP_FRAMES = 5  # first frames after opening are dark while auto-exposure settles
# DirectShow needs a moment after releasing one device before the next opens. Measured on
# the kiosk PC: back to back, 5 of 6 cameras answered; with 0.5 s between them, all 6.
SETTLE_SECONDS = 0.5


@dataclass
class CameraDevice:
    index: int
    name: str


class CameraManager:
    def __init__(self) -> None:
        self.cameras: list[CameraDevice] = []
        self._lock = threading.Lock()
        self._detect()

    # ── Detection ──────────────────────────────────────────────────────────────

    def _open(self, idx: int) -> Optional[cv2.VideoCapture]:
        cap = cv2.VideoCapture(idx, cv2.CAP_DSHOW)
        if not cap.isOpened():
            cap.release()
            return None
        return cap

    def _probe(self, idx: int) -> Optional[CameraDevice]:
        cap = self._open(idx)
        if cap is None:
            return None
        ok, _ = cap.read()
        backend = cap.getBackendName()
        cap.release()
        time.sleep(SETTLE_SECONDS)
        return CameraDevice(index=idx, name=f"USB Camera {idx} ({backend})") if ok else None

    def _detect(self) -> None:
        """Scan USB indices one at a time, then retry the ones that did not answer once."""
        logger.info("Scanning for USB cameras (indices 0..%d), one at a time…", MAX_CAMERAS - 1)
        found: dict[int, CameraDevice] = {}

        with self._lock:
            for attempt in (1, 2):
                for idx in range(MAX_CAMERAS):
                    if idx in found:
                        continue
                    device = self._probe(idx)
                    if device:
                        found[idx] = device
                        logger.info("  Found camera %d: %s%s", idx, device.name, " (retry)" if attempt == 2 else "")

        self.cameras = [found[i] for i in sorted(found)]
        logger.info("Detected %d camera(s)", len(self.cameras))

    def rescan(self) -> None:
        """Re-detect, so a camera plugged in after startup is found on the next reconnect."""
        self._detect()

    # ── Public API ─────────────────────────────────────────────────────────────

    def get_camera_list(self) -> list[dict]:
        """Return serialisable list for CAMERA_CONNECTED message."""
        return [{"index": cam.index, "name": cam.name} for cam in self.cameras]

    def capture(self, camera_index: int) -> Optional[str]:
        """
        Capture one frame from the camera at `camera_index`.

        Returns base64-encoded JPEG string, or None on failure (including the camera being
        in use by the kiosk browser right now). Does NOT raise.
        """
        if not any(c.index == camera_index for c in self.cameras):
            logger.warning("Capture requested for unknown camera index %d", camera_index)
            return None

        with self._lock:
            cap = self._open(camera_index)
            if cap is None:
                logger.warning("Camera %d would not open (in use by the kiosk browser?)", camera_index)
                return None
            try:
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, CAPTURE_WIDTH)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, CAPTURE_HEIGHT)
                frame = None
                for _ in range(WARMUP_FRAMES):
                    ok, f = cap.read()
                    if ok and f is not None:
                        frame = f
            finally:
                cap.release()
                time.sleep(SETTLE_SECONDS)

        if frame is None:
            logger.warning("Failed to read a frame from camera %d", camera_index)
            return None

        ok, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])
        if not ok:
            logger.warning("JPEG encode failed for camera %d", camera_index)
            return None

        return base64.b64encode(buffer.tobytes()).decode("utf-8")

    def release(self) -> None:
        """Nothing stays open between captures; kept so callers' shutdown path is unchanged."""
        self.cameras = []
        logger.info("Camera manager stopped")
