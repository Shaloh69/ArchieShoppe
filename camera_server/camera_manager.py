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

Changed 2026-11-08 (the kiosk "does not take images" report; the camera server is now also
what takes the kiosk's drop-off and return photos, see docs/decisions/kiosk-locker-camera-capture.md):
- Backends in order (CAMERA_BACKENDS, default "dshow,msmf"): an index DirectShow will not open
  or read is tried with Media Foundation. The backend that worked is remembered per camera.
- The log's repeated "VIDEOIO(DSHOW): backend is generally available but can't be used to
  capture by index" was OpenCV probing indices with no camera behind them (the scan tried
  0..9 for six cameras, twice). The scan now stops after MISSES_BEFORE_STOP empty indices past
  the last camera found, and OpenCV's own log is set to errors only.
- A capture asks for MJPG first (1280x720 uncompressed YUY2 does not fit a USB 2.0 camera's
  bandwidth on some models, which shows up as an open camera that never returns a frame), and
  if no frame comes at the configured size, retries once at the camera's default size, then
  once with the next backend.
"""

import base64
import logging
import os
import threading
import time
from dataclasses import dataclass
from typing import Callable, Optional

import cv2

from config import CAPTURE_WIDTH, CAPTURE_HEIGHT, JPEG_QUALITY

logger = logging.getLogger("camera_manager")

try:  # OpenCV >= 4.5 has its own logger; the per-index probe warnings are noise, real errors stay.
    cv2.utils.logging.setLogLevel(cv2.utils.logging.LOG_LEVEL_ERROR)
except AttributeError:
    pass

MAX_CAMERAS = 10  # scan indices 0..9
MISSES_BEFORE_STOP = 2  # empty indices past the last camera found before the scan stops
WARMUP_FRAMES = 5  # first frames after opening are dark while auto-exposure settles
# DirectShow needs a moment after releasing one device before the next opens. Measured on
# the kiosk PC: back to back, 5 of 6 cameras answered; with 0.5 s between them, all 6.
SETTLE_SECONDS = float(os.getenv("CAMERA_SETTLE_SECONDS", "0.5"))

_BACKENDS = {
    "dshow": getattr(cv2, "CAP_DSHOW", 700),
    "msmf": getattr(cv2, "CAP_MSMF", 1400),
    "any": getattr(cv2, "CAP_ANY", 0),
}


def backend_order() -> list[tuple[str, int]]:
    names = [n.strip().lower() for n in os.getenv("CAMERA_BACKENDS", "dshow,msmf").split(",") if n.strip()]
    order = [(n, _BACKENDS[n]) for n in names if n in _BACKENDS]
    return order or [("dshow", _BACKENDS["dshow"])]


@dataclass
class CameraDevice:
    index: int
    name: str
    backend: str = "dshow"


class CameraManager:
    def __init__(self, video_capture: Callable[..., "cv2.VideoCapture"] = cv2.VideoCapture, sleep=time.sleep) -> None:
        # Injected for camera_server/test_camera_manager.py (no cameras on a dev machine).
        self._video_capture = video_capture
        self._sleep = sleep
        self.cameras: list[CameraDevice] = []
        self._lock = threading.Lock()
        self._detect()

    # ── Detection ──────────────────────────────────────────────────────────────

    def _open(self, idx: int, backend: int):
        cap = self._video_capture(idx, backend)
        if not cap.isOpened():
            cap.release()
            return None
        return cap

    def _probe(self, idx: int) -> Optional[CameraDevice]:
        for name, backend in backend_order():
            cap = self._open(idx, backend)
            if cap is None:
                continue
            ok, _ = cap.read()
            cap.release()
            self._sleep(SETTLE_SECONDS)
            if ok:
                return CameraDevice(index=idx, name=f"USB Camera {idx} ({name.upper()})", backend=name)
        return None

    def _detect(self) -> None:
        """Scan USB indices one at a time, then retry the ones that did not answer once."""
        logger.info("Scanning for USB cameras (indices 0..%d), one at a time…", MAX_CAMERAS - 1)
        found: dict[int, CameraDevice] = {}

        with self._lock:
            for attempt in (1, 2):
                misses = 0
                for idx in range(MAX_CAMERAS):
                    if idx in found:
                        misses = 0
                        continue
                    device = self._probe(idx)
                    if device:
                        found[idx] = device
                        misses = 0
                        logger.info("  Found camera %d: %s%s", idx, device.name, " (retry)" if attempt == 2 else "")
                    else:
                        misses += 1
                        # Cameras enumerate from 0 without gaps; past the last one, every index is empty.
                        if found and misses >= MISSES_BEFORE_STOP and idx > max(found):
                            break

        self.cameras = [found[i] for i in sorted(found)]
        logger.info("Detected %d camera(s)", len(self.cameras))

    def rescan(self) -> None:
        """Re-detect, so a camera plugged in after startup is found on the next reconnect."""
        self._detect()

    # ── Public API ─────────────────────────────────────────────────────────────

    def get_camera_list(self) -> list[dict]:
        """Return serialisable list for CAMERA_CONNECTED message."""
        return [{"index": cam.index, "name": cam.name} for cam in self.cameras]

    def _read(self, idx: int, backend: int, sized: bool):
        """Open, read the warm-up frames, keep the last good one, release. None when no frame came."""
        cap = self._open(idx, backend)
        if cap is None:
            return None
        frame = None
        try:
            cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*"MJPG"))
            if sized:
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, CAPTURE_WIDTH)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, CAPTURE_HEIGHT)
            for _ in range(WARMUP_FRAMES):
                ok, f = cap.read()
                if ok and f is not None:
                    frame = f
        finally:
            cap.release()
            self._sleep(SETTLE_SECONDS)
        return frame

    def capture(self, camera_index: int) -> Optional[str]:
        """
        Capture one frame from the camera at `camera_index`.

        Returns base64-encoded JPEG string, or None on failure (including the camera being
        in use by the kiosk browser right now). Does NOT raise.
        """
        device = next((c for c in self.cameras if c.index == camera_index), None)
        if device is None:
            logger.warning("Capture requested for unknown camera index %d", camera_index)
            return None

        # The backend that answered the scan first, then the others.
        order = backend_order()
        order.sort(key=lambda b: 0 if b[0] == device.backend else 1)

        frame = None
        with self._lock:
            for name, backend in order:
                for sized in (True, False):
                    frame = self._read(camera_index, backend, sized)
                    if frame is not None:
                        if not sized or name != device.backend:
                            logger.info("Camera %d answered with %s%s", camera_index, name.upper(), "" if sized else " at its default size")
                        device.backend = name
                        break
                if frame is not None:
                    break

        if frame is None:
            logger.warning("No frame from camera %d with %s (in use by the kiosk browser, or unplugged?)",
                           camera_index, "/".join(n.upper() for n, _ in order))
            return None

        ok, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])
        if not ok:
            logger.warning("JPEG encode failed for camera %d", camera_index)
            return None

        return base64.b64encode(buffer.tobytes()).decode("utf-8")

    def open_stream(self, camera_index: int):
        """
        Phase 5E E4.2: an opened capture for a recording (recorder.py), the backend that answered the scan first. The caller
        releases it. None for an unknown index or a camera that will not open (in use by the kiosk browser, unplugged).
        """
        device = next((c for c in self.cameras if c.index == camera_index), None)
        if device is None:
            return None
        order = backend_order()
        order.sort(key=lambda b: 0 if b[0] == device.backend else 1)
        for _name, backend in order:
            cap = self._open(camera_index, backend)
            if cap is not None:
                return cap
        return None

    def release(self) -> None:
        """Nothing stays open between captures; kept so callers' shutdown path is unchanged."""
        self.cameras = []
        logger.info("Camera manager stopped")
