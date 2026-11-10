"""
camera_server/recorder.py
-------------------------
Phase 5E E4.2 (docs/decisions/locker-openings-and-recordings.md): record a locker's camera while the locker is open, up to
10 minutes, independently of the lock relocking, then hand the clip back to be uploaded.

- One recording per camera at a time: a second RECORD_SLOT for the same camera stops the first (its clip is still delivered).
- One stream per camera (measured on the kiosk PC: a camera cannot be opened twice): while a camera records, `latest_jpeg()`
  answers a CAPTURE_SLOT for it from the recorder's last frame instead of opening the camera again.
- WebM (VP8) at 640x480, 10 fps: small, and plays in the admin's browser (an MJPEG AVI does not; measured 2026-11-08: this
  OpenCV build writes VP80/VP90 WebM, not H.264).
- Everything that touches OpenCV or the clock is injected, so test_recorder.py runs without cameras.
- Recordings yield to captures (2026-11-11, docs/decisions/camera-identity-by-usb-path.md). Measured on the kiosk PC: with
  five cameras streaming, the sixth cannot capture at all (no USB bandwidth left), and a capture is evidence (a drop-off or
  return photo, an admin test). `paused(fn)` makes every recording release its camera, runs fn, and lets them reopen and go
  on writing the same clip: a gap of a second or two in the recordings instead of a missing photo.
"""

from __future__ import annotations

import base64
import logging
import os
import tempfile
import threading
import time
from dataclasses import dataclass, field
from typing import Callable, Optional

import cv2

logger = logging.getLogger("recorder")

WIDTH, HEIGHT, FPS = 640, 480, 10
MAX_SECONDS = 600


@dataclass
class Recording:
    opening_id: str
    camera_index: int
    path: str
    max_seconds: int
    stop: threading.Event = field(default_factory=threading.Event)
    frames: int = 0
    latest: object = None
    started: bool = False
    error: Optional[str] = None
    seconds: float = 0.0
    thread: Optional[threading.Thread] = None
    released: threading.Event = field(default_factory=threading.Event)  # set while it has let go of its camera for a pause
    pauses: int = 0


class Recorder:
    def __init__(
        self,
        open_camera: Callable[[int], object],
        writer_factory: Callable[..., object] = cv2.VideoWriter,
        clock: Callable[[], float] = time.monotonic,
        sleep: Callable[[float], None] = time.sleep,
        out_dir: Optional[str] = None,
    ) -> None:
        # open_camera(index) returns an opened cv2.VideoCapture-like object, or None.
        self._open_camera = open_camera
        self._writer_factory = writer_factory
        self._clock = clock
        self._sleep = sleep
        self._out_dir = out_dir or tempfile.gettempdir()
        self._lock = threading.Lock()
        self._by_camera: dict[int, Recording] = {}
        self._by_opening: dict[str, Recording] = {}
        self._pause_lock = threading.Lock()  # one pause at a time
        self._paused = threading.Event()

    # ── public ────────────────────────────────────────────────────────────────

    def start(
        self,
        opening_id: str,
        camera_index: int,
        max_seconds: int = MAX_SECONDS,
        on_started: Callable[[str], None] = lambda _id: None,
        on_done: Callable[[Recording], None] = lambda _r: None,
    ) -> Recording:
        """Start recording `camera_index` for `opening_id` on its own thread; returns at once."""
        max_seconds = max(1, min(MAX_SECONDS, int(max_seconds or MAX_SECONDS)))
        with self._lock:
            previous = self._by_camera.get(camera_index)
        if previous:
            logger.info("Camera %d already recording %s: stopping it for %s", camera_index, previous.opening_id, opening_id)
            previous.stop.set()
            if previous.thread:
                previous.thread.join(timeout=5)
        path = os.path.join(self._out_dir, f"unithrift-rec-{opening_id}.webm")
        rec = Recording(opening_id=opening_id, camera_index=camera_index, path=path, max_seconds=max_seconds)
        with self._lock:
            self._by_camera[camera_index] = rec
            self._by_opening[opening_id] = rec
        rec.thread = threading.Thread(target=self._run, args=(rec, on_started, on_done), daemon=True, name=f"rec-{opening_id}")
        rec.thread.start()
        return rec

    def stop(self, opening_id: str) -> bool:
        with self._lock:
            rec = self._by_opening.get(opening_id)
        if not rec:
            return False
        rec.stop.set()
        return True

    def is_recording(self, camera_index: int) -> bool:
        with self._lock:
            return camera_index in self._by_camera

    def paused(self, fn: Callable[[], object], timeout: float = 3.0):
        """Run fn() while every recording has released its camera (each waits up to `timeout` s to let go), then resume them."""
        with self._pause_lock:
            with self._lock:
                recs = list(self._by_camera.values())
            self._paused.set()
            try:
                for rec in recs:
                    if not rec.released.wait(timeout):
                        logger.warning("Recording %s did not release camera %d in time", rec.opening_id, rec.camera_index)
                return fn()
            finally:
                self._paused.clear()

    def any_recording(self) -> bool:
        with self._lock:
            return bool(self._by_camera)

    def latest_jpeg(self, camera_index: int, quality: int = 85) -> Optional[str]:
        """The recording camera's last frame as base64 JPEG (a capture during a recording), or None."""
        with self._lock:
            rec = self._by_camera.get(camera_index)
        if rec is None or rec.latest is None:
            return None
        ok, buf = cv2.imencode(".jpg", rec.latest, [cv2.IMWRITE_JPEG_QUALITY, quality])
        return base64.b64encode(buf.tobytes()).decode("utf-8") if ok else None

    def stop_all(self) -> None:
        with self._lock:
            recs = list(self._by_camera.values())
        for rec in recs:
            rec.stop.set()
        for rec in recs:
            if rec.thread:
                rec.thread.join(timeout=5)

    # ── the recording thread ──────────────────────────────────────────────────

    @staticmethod
    def _configure(cap) -> None:
        cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*"MJPG"))
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, WIDTH)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, HEIGHT)

    def _paused_wait(self) -> None:
        time.sleep(0.05)  # real time, not the injected clock: a pause lasts as long as a real capture

    def _run(self, rec: Recording, on_started, on_done) -> None:
        cap = writer = None
        began = self._clock()
        try:
            cap = self._open_camera(rec.camera_index)
            if cap is None:
                rec.error = f"Camera {rec.camera_index} could not be opened"
                return
            self._configure(cap)
            writer = self._writer_factory(rec.path, cv2.VideoWriter_fourcc(*"VP80"), FPS, (WIDTH, HEIGHT))
            began = self._clock()
            rec.started = True
            on_started(rec.opening_id)
            interval = 1.0 / FPS
            misses = 0
            while not rec.stop.is_set():
                if self._clock() - began >= rec.max_seconds:
                    break
                if self._paused.is_set():
                    cap.release()
                    cap = None
                    rec.released.set()
                    while self._paused.is_set() and not rec.stop.is_set():
                        self._paused_wait()
                    rec.released.clear()
                    rec.pauses += 1
                    if rec.stop.is_set():
                        break
                    cap = self._open_camera(rec.camera_index)
                    if cap is None:
                        rec.error = f"Camera {rec.camera_index} could not be reopened after a pause"
                        break
                    self._configure(cap)
                    continue
                tick = self._clock()
                ok, frame = cap.read()
                if not ok or frame is None:
                    misses += 1
                    if misses >= 50:  # 5 s of nothing: the camera went away
                        rec.error = f"Camera {rec.camera_index} stopped sending frames"
                        break
                    self._sleep(interval)
                    continue
                misses = 0
                if frame.shape[1] != WIDTH or frame.shape[0] != HEIGHT:
                    frame = cv2.resize(frame, (WIDTH, HEIGHT))
                writer.write(frame)
                rec.latest = frame
                rec.frames += 1
                spent = self._clock() - tick
                if spent < interval:
                    self._sleep(interval - spent)
        except Exception as e:  # never kill the server for one recording
            rec.error = f"Recording failed: {e}"
        finally:
            rec.seconds = max(0.0, self._clock() - began)
            if writer is not None:
                writer.release()
            if cap is not None:
                cap.release()
            with self._lock:
                if self._by_camera.get(rec.camera_index) is rec:
                    del self._by_camera[rec.camera_index]
                self._by_opening.pop(rec.opening_id, None)
            if rec.frames == 0 and not rec.error:
                rec.error = "No frames were recorded"
            on_done(rec)


def http_base(ws_url: str) -> str:
    """ws://host:3001 -> http://host:3001, wss://host -> https://host (the API's HTTP origin from the camera WS URL)."""
    base = ws_url.rstrip("/")
    if base.startswith("wss://"):
        return "https://" + base[len("wss://"):]
    if base.startswith("ws://"):
        return "http://" + base[len("ws://"):]
    return base


def multipart_body(fields: dict[str, str], file_field: str, filename: str, content: bytes, content_type: str) -> tuple[bytes, str]:
    """A multipart/form-data body (standard library only): returns (body, content-type header)."""
    boundary = "----unithrift" + os.urandom(12).hex()
    parts: list[bytes] = []
    for name, value in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    parts.append(
        f'--{boundary}\r\nContent-Disposition: form-data; name="{file_field}"; filename="{filename}"\r\n'
        f"Content-Type: {content_type}\r\n\r\n".encode()
        + content
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def upload_clip(api_base: str, camera_key: str, rec: Recording, timeout: float = 120.0) -> int:
    """POST the clip to /api/openings/:id/recording with the camera key. Returns the HTTP status (0 on a network error)."""
    import urllib.error
    import urllib.request

    with open(rec.path, "rb") as fh:
        content = fh.read()
    body, ctype = multipart_body({"seconds": str(round(rec.seconds))}, "video", os.path.basename(rec.path), content, "video/webm")
    req = urllib.request.Request(
        f"{api_base}/api/openings/{rec.opening_id}/recording",
        data=body,
        method="POST",
        headers={"Content-Type": ctype, "x-camera-key": camera_key},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0
