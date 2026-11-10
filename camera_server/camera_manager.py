"""
camera_server/camera_manager.py
--------------------------------
Finds the kiosk's USB cameras and captures JPEG frames on demand.

Open only while capturing (changed 2026-10-29). This used to keep every camera's
VideoCapture open from startup. Measured on the kiosk PC: its six USB 2.0 cameras each
open fine one at a time, but with one stream running DirectShow refuses every other index
(also with MJPG at 640x480), so the server only ever saw 1 camera. The camera it held was
also then unavailable to the kiosk browser's own photo step (getUserMedia on the same
device), which showed "Camera unavailable" with the camera plugged in.

So a capture opens its camera, reads a few warm-up frames (auto-exposure), keeps the last,
and releases it. One capture at a time (the lock), so two never compete for USB bandwidth.

Changed 2026-11-08 (the kiosk "does not take images" report): backends DSHOW then MSMF, MJPG first, a retry at the camera's
default size; OpenCV's own per-index log set to errors only.

Changed 2026-11-11 (live: "three cameras returning no images, now all of them"; docs/decisions/camera-identity-by-usb-path.md):
- A camera NUMBER is no longer an OpenCV index. Measured on the kiosk PC, DirectShow and Media Foundation number the six
  cameras in different orders (DSHOW 1 is MSMF 3, DSHOW 2 is MSMF 4, ...), so the old fallback "index N with the other backend"
  opened another physical camera; and indices renumber when a camera changes USB port. Each number is now a camera_map.json
  entry holding the camera's USB device key (camera_map.py), and a capture opens THAT device's own index on each backend.
- Finding cameras lists devices (device_paths.py) instead of opening each one, so a scan never fights the kiosk browser or a
  recording for a camera, and is cheap enough to run before every capture, after a failed one and on an idle timer
  (main.py). When devices cannot be listed (not Windows, a COM failure) it falls back to the old probe by index.
- Media Foundation first (CAMERA_BACKENDS default "msmf,dshow"), and ALWAYS for a recording's stream. Measured on the kiosk
  PC: DirectShow ignores the MJPG request and streams uncompressed YUY2; while one camera streams through DirectShow, no other
  camera opens through DirectShow and Media Foundation captures fail for lack of USB bandwidth (0xC00D3704), which is why every
  other camera "returned no images" for up to 10 minutes after each unlock (each opening records). With two cameras recording
  through Media Foundation, both kept streaming and a third camera still captured through Media Foundation (5/5 frames at
  640x480 every time; 1280x720 on some cameras, hence the default-size retry).
"""

from __future__ import annotations

import base64
import logging
import os
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Callable, Optional

import cv2

import camera_map
import device_paths
from config import CAPTURE_WIDTH, CAPTURE_HEIGHT, JPEG_QUALITY

logger = logging.getLogger("camera_manager")

try:  # OpenCV >= 4.5 has its own logger; the per-index probe warnings are noise, real errors stay.
    cv2.utils.logging.setLogLevel(cv2.utils.logging.LOG_LEVEL_ERROR)
except AttributeError:
    pass

MAX_CAMERAS = 10  # legacy probe: indices 0..9
MISSES_BEFORE_STOP = 2  # legacy probe: empty indices past the last camera found before the scan stops
WARMUP_FRAMES = 5  # first frames after opening are dark while auto-exposure settles
# DirectShow needs a moment after releasing one device before the next opens. Measured on
# the kiosk PC: back to back, 5 of 6 cameras answered; with 0.5 s between them, all 6.
SETTLE_SECONDS = float(os.getenv("CAMERA_SETTLE_SECONDS", "0.5"))
MAP_PATH = os.getenv("CAMERA_MAP_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "camera_map.json"))

_BACKENDS = {
    "dshow": getattr(cv2, "CAP_DSHOW", 700),
    "msmf": getattr(cv2, "CAP_MSMF", 1400),
    "any": getattr(cv2, "CAP_ANY", 0),
}

_DEFAULT = object()


def backend_order() -> list[tuple[str, int]]:
    names = [n.strip().lower() for n in os.getenv("CAMERA_BACKENDS", "msmf,dshow").split(",") if n.strip()]
    order = [(n, _BACKENDS[n]) for n in names if n in _BACKENDS]
    return order or [("msmf", _BACKENDS["msmf"])]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


@dataclass
class CameraDevice:
    """A camera number as the API knows it. `key` is None in the legacy probe (index = OpenCV index on every backend)."""

    index: int
    name: str
    backend: str = ""  # the backend that answered last; "" = backend_order()'s first
    key: Optional[str] = None
    dshow: Optional[int] = None
    msmf: Optional[int] = None
    moved_at: Optional[str] = None

    def index_for(self, backend: str) -> Optional[int]:
        if self.key is None:
            return self.index
        return {"dshow": self.dshow, "msmf": self.msmf}.get(backend)


class CameraManager:
    def __init__(
        self,
        video_capture: Callable[..., "cv2.VideoCapture"] = cv2.VideoCapture,
        sleep=time.sleep,
        enumerate_devices=_DEFAULT,
        map_path=_DEFAULT,
        now: Callable[[], str] = _now,
    ) -> None:
        # Injected for test_camera_manager.py (no cameras on a dev machine). enumerate_devices() returns
        # list[device_paths.Device], or None when devices cannot be listed (the legacy probe by index then runs).
        self._video_capture = video_capture
        self._sleep = sleep
        self._enumerate = device_paths.enumerate_cameras if enumerate_devices is _DEFAULT else enumerate_devices
        self._map_path = MAP_PATH if map_path is _DEFAULT else map_path
        self._now = now
        self.cameras: list[CameraDevice] = []  # present now: what CAMERA_CONNECTED reports
        self.missing: list[camera_map.Entry] = []  # mapped, gone for MISSING_AFTER scans
        self.identified = False  # True when cameras are known by USB device key
        self._entries: list[camera_map.Entry] = camera_map.load(self._map_path)
        self._backend_pref: dict[int, str] = {}
        self._lock = threading.Lock()  # one camera open at a time
        self._state_lock = threading.Lock()  # one scan at a time
        self.rescan()

    # ── Finding cameras ────────────────────────────────────────────────────────

    def report(self) -> tuple[list[dict], list[dict]]:
        """(cameras, missing) exactly as CAMERA_CONNECTED sends them."""
        cams = [
            {"index": c.index, "name": c.name, **({"key": c.key, "movedAt": c.moved_at} if c.key else {})}
            for c in self.cameras
        ]
        missing = [{"index": e.index, "name": e.name, "key": e.key, "since": e.missing_since} for e in self.missing]
        return cams, missing

    def rescan(self, probe: bool = True) -> bool:
        """
        List the cameras again and update the numbers. Returns True when what CAMERA_CONNECTED reports changed.
        `probe=False` (before a capture, the idle timer): never fall back to the legacy probe, which opens every camera.
        """
        with self._state_lock:
            before = self.report()
            try:
                devices = self._enumerate() if self._enumerate else None
            except Exception as e:  # noqa: BLE001 - a scan must never kill the server
                logger.warning("Listing cameras failed: %s", e)
                devices = None

            if devices is None:
                # Identified before and listing failed once: keep the last known state rather than renumber by probing.
                if probe and not self.identified:
                    self._probe_all()
            else:
                result = camera_map.reconcile(self._entries, devices, self._now())
                for line in result.changes:
                    if "moved" in line or "missing" in line:
                        logger.warning("%s", line)
                    else:
                        logger.info("%s", line)
                persisted_before = [(e.index, e.key, e.moved_at) for e in self._entries]
                self._entries = result.entries
                if [(e.index, e.key, e.moved_at) for e in self._entries] != persisted_before:
                    try:
                        camera_map.save(self._map_path, self._entries)
                    except OSError as e:
                        logger.error("Could not save the camera map: %s", e)
                self.identified = True
                self.cameras = [
                    CameraDevice(
                        index=e.index,
                        name=e.name,
                        key=e.key,
                        dshow=e.dshow,
                        msmf=e.msmf,
                        moved_at=e.moved_at,
                        backend=self._backend_pref.get(e.index, ""),
                    )
                    for e in self._entries
                    if e.present
                ]
                self.missing = [e for e in self._entries if e.missing]
            changed = self.report() != before
        if changed:
            logger.info(
                "Cameras: %s%s",
                ", ".join(f"{c.index}=dshow {c.dshow}/msmf {c.msmf}" if c.key else str(c.index) for c in self.cameras) or "none",
                f"; missing {', '.join(str(e.index) for e in self.missing)}" if self.missing else "",
            )
        return changed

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

    def _probe_all(self) -> None:
        """Legacy (devices cannot be listed): open indices one at a time, then retry the ones that did not answer once."""
        logger.info("Scanning for USB cameras by index (0..%d), one at a time…", MAX_CAMERAS - 1)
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
        self.missing = []
        logger.info("Detected %d camera(s)", len(self.cameras))

    # ── Public API ─────────────────────────────────────────────────────────────

    def get_camera_list(self) -> list[dict]:
        """Return serialisable list for CAMERA_CONNECTED message."""
        return self.report()[0]

    def _device(self, camera_index: int) -> Optional[CameraDevice]:
        return next((c for c in self.cameras if c.index == camera_index), None)

    def _attempts(self, device: CameraDevice, first: Optional[str] = None) -> list[tuple[str, int, int]]:
        """(backend name, backend id, the OpenCV index of THIS camera on that backend): `first`, else the backend that worked
        last, else backend_order()."""
        order = backend_order()
        lead = first or device.backend
        order.sort(key=lambda b: 0 if b[0] == lead else 1)
        out = []
        for name, backend in order:
            idx = device.index_for(name)
            if idx is not None:
                out.append((name, backend, idx))
        return out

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

    def _grab(self, device: CameraDevice):
        attempts = self._attempts(device)
        with self._lock:
            for name, backend, idx in attempts:
                for sized in (True, False):
                    frame = self._read(idx, backend, sized)
                    if frame is not None:
                        if not sized or (device.backend and name != device.backend):
                            logger.info("Camera %d answered with %s index %d%s", device.index, name.upper(), idx, "" if sized else " at its default size")
                        device.backend = name
                        self._backend_pref[device.index] = name
                        return frame
        return None

    def capture(self, camera_index: int) -> Optional[str]:
        """
        Capture one frame from camera number `camera_index`.

        Returns base64-encoded JPEG string, or None on failure (including the camera being
        in use by the kiosk browser right now). Does NOT raise.
        """
        self.rescan(probe=False)  # cheap (no camera opened): current indices, and a moved camera found before we open the wrong one
        device = self._device(camera_index)
        if device is None:
            missing = any(e.index == camera_index for e in self.missing)
            logger.warning("Capture requested for camera %d: %s", camera_index, "it is missing" if missing else "no such camera")
            return None

        frame = self._grab(device)
        if frame is None and self.identified:
            # On a failure, look again: if the camera re-enumerated (new indices, a new port), try once more where it is now.
            before = (device.key, device.dshow, device.msmf)
            self.rescan(probe=False)
            again = self._device(camera_index)
            if again is not None and (again.key, again.dshow, again.msmf) != before:
                logger.info("Camera %d changed after a failed capture; trying it again", camera_index)
                frame = self._grab(again)

        if frame is None:
            logger.warning("No frame from camera %d (in use by the kiosk browser, or unplugged?)", camera_index)
            return None

        ok, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])
        if not ok:
            logger.warning("JPEG encode failed for camera %d", camera_index)
            return None

        return base64.b64encode(buffer.tobytes()).decode("utf-8")

    def open_stream(self, camera_index: int):
        """
        Phase 5E E4.2: an opened capture for a recording (recorder.py) of camera number `camera_index`, through Media
        Foundation whenever it opens (a DirectShow stream blocks every other camera, see the module docstring). The caller
        releases it. None for an unknown or missing camera, or one that will not open (unplugged).
        """
        self.rescan(probe=False)
        device = self._device(camera_index)
        if device is None:
            return None
        for _name, backend, idx in self._attempts(device, first="msmf"):
            cap = self._open(idx, backend)
            if cap is not None:
                return cap
        return None

    def release(self) -> None:
        """Nothing stays open between captures; kept so callers' shutdown path is unchanged."""
        self.cameras = []
        logger.info("Camera manager stopped")
