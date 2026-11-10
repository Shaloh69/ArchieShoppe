"""
camera_server/main.py
---------------------
UniThrift Camera Server — runs on the Windows 11 laptop that has the USB cameras.

Flow:
  1. Auto-detects all USB cameras via OpenCV.
  2. Opens a persistent WebSocket to the Render API at /ws/camera?key=<secret>.
  3. Sends CAMERA_CONNECTED with the list of detected cameras.
  4. Waits for CAPTURE_SLOT commands from the admin panel.
  5. Captures a JPEG from the requested camera index, base64-encodes it,
     and sends it back as CAPTURE_RESULT.
  6. Reconnects automatically if the WebSocket drops (Render free-tier sleeps).

Changed 2026-11-11 (live: "The locker camera service is offline" for 13 minutes after an API restart;
docs/decisions/camera-identity-by-usb-path.md):
  - WebSocket ping/pong is on (PING_INTERVAL / PING_TIMEOUT). With ping_interval=None and a HEARTBEAT loop that only
    sends, a half-open socket (the API restarted, a Wi-Fi blip) went unnoticed until Windows gave up on it (WinError 121
    after ~13 min). Now a missing pong closes it within PING_INTERVAL + PING_TIMEOUT and the reconnect loop takes over.
  - Cameras are known by USB port (camera_manager.py, camera_map.py). The list is re-read on every connect, before every
    capture, after a failed one, and every CAMERA_RESCAN_SECONDS while idle (never while recording); when it changes, a
    new CAMERA_CONNECTED goes out, with the additive `missing` list, so admin /lockers can show a moved or missing camera.

Run via:  start.bat  (or  python main.py  directly)
"""

import asyncio
import json
import logging
import signal
import sys
import time

import websockets
from websockets.exceptions import ConnectionClosed, WebSocketException

import os

from camera_manager import CameraManager
from config import (
    get_ws_url, RECONNECT_DELAY, HEARTBEAT_INTERVAL, WS_URL, CAMERA_WS_SECRET, PING_INTERVAL, PING_TIMEOUT, CAMERA_RESCAN_SECONDS,
)
from recorder import MAX_SECONDS, Recorder, Recording, http_base, upload_clip
import uploads

# ── Logging ────────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("camera_server")

# ── Globals ───────────────────────────────────────────────────────────────────
camera_manager: CameraManager | None = None
recorder: Recorder | None = None
# The live socket, for reports from recording threads (the session may have reconnected since the recording began).
current_ws = None
_shutdown = asyncio.Event()
CLOSE_TIMEOUT = 5


# ── Message handlers ──────────────────────────────────────────────────────────

async def handle_message(ws, raw: str) -> None:
    """Dispatch incoming server command."""
    try:
        msg = json.loads(raw)
    except json.JSONDecodeError:
        logger.warning("Received non-JSON message")
        return

    msg_type = msg.get("type", "")

    if msg_type == "CAPTURE_SLOT":
        await handle_capture(ws, msg)

    elif msg_type == "RECORD_SLOT":
        await handle_record(ws, msg)

    elif msg_type == "STOP_RECORDING":
        if recorder:
            recorder.stop(str(msg.get("openingId", "")))

    elif msg_type == "HEARTBEAT_ACK":
        pass  # server acknowledged our heartbeat — nothing to do

    elif msg_type == "CAMERA_ASSIGNMENTS":
        # Server sends current slot→camera assignments on connect.
        # We don't need to do anything with it here; it's informational.
        logger.info("Camera assignments received: %s", msg.get("assignments"))

    else:
        logger.warning("Unknown message type: %s", msg_type)


async def handle_capture(ws, msg: dict) -> None:
    """Capture a frame and send CAPTURE_RESULT or CAPTURE_ERROR."""
    request_id = msg.get("requestId", "")
    slot_id = msg.get("slotId", "")
    camera_index = msg.get("cameraIndex")

    if camera_index is None:
        await ws.send(json.dumps({
            "type": "CAPTURE_ERROR",
            "requestId": request_id,
            "slotId": slot_id,
            "error": "cameraIndex not provided",
        }))
        return

    logger.info("Capturing slot %s from camera index %d …", slot_id, camera_index)

    # Phase 5E E4.2: a camera that is recording cannot be opened twice; answer from the recorder's latest frame.
    if recorder and recorder.is_recording(camera_index):
        image_data = recorder.latest_jpeg(camera_index)
        if image_data:
            logger.info("Camera %d is recording: answered from its latest frame (%d bytes base64)", camera_index, len(image_data))
            await ws.send(json.dumps({"type": "CAPTURE_RESULT", "requestId": request_id, "slotId": slot_id, "imageData": image_data}))
            return

    # Off the event loop: a capture opens the camera and reads warm-up frames (~1 s), which
    # would otherwise stall the heartbeat.
    before = cameras_message()
    image_data = await asyncio.to_thread(camera_manager.capture, camera_index) if camera_manager else None
    if image_data is None and camera_manager and recorder and recorder.any_recording():
        # No USB bandwidth left while other cameras record (measured 2026-11-11): they let go for this capture, then resume.
        logger.info("Capture of camera %d failed while recording: pausing the recordings for it", camera_index)
        image_data = await asyncio.to_thread(recorder.paused, lambda: camera_manager.capture(camera_index))
    if camera_manager and cameras_message() != before:  # the capture's own rescan found a moved, missing or new camera
        await send_cameras(ws)

    if image_data is None:
        logger.warning("Capture failed for camera %d", camera_index)
        await ws.send(json.dumps({
            "type": "CAPTURE_ERROR",
            "requestId": request_id,
            "slotId": slot_id,
            "error": capture_error_text(camera_index),
        }))
        return

    logger.info("Capture success — sending %d bytes (base64)", len(image_data))
    await ws.send(json.dumps({
        "type": "CAPTURE_RESULT",
        "requestId": request_id,
        "slotId": slot_id,
        "imageData": image_data,
    }))


async def handle_record(ws, msg: dict) -> None:
    """
    Phase 5E E4.2 (docs/decisions/locker-openings-and-recordings.md): record a locker's camera while it is open, up to
    maxSeconds (600), independently of the lock; report RECORDING_STARTED / RECORDING_ERROR over the socket and upload the
    clip over HTTP to /api/openings/:id/recording with the camera key.
    """
    opening_id = str(msg.get("openingId", ""))
    camera_index = msg.get("cameraIndex")
    max_seconds = int(msg.get("maxSeconds") or MAX_SECONDS)
    if not opening_id or camera_index is None or recorder is None:
        await ws.send(json.dumps({"type": "RECORDING_ERROR", "openingId": opening_id, "error": "openingId and cameraIndex are required"}))
        return
    loop = asyncio.get_running_loop()

    def send(payload: dict) -> None:
        sock = current_ws
        if sock is not None:
            asyncio.run_coroutine_threadsafe(sock.send(json.dumps(payload)), loop)

    def on_started(oid: str) -> None:
        send({"type": "RECORDING_STARTED", "openingId": oid})

    def on_done(rec) -> None:
        if rec.frames == 0:
            send({"type": "RECORDING_ERROR", "openingId": rec.opening_id, "error": rec.error or "No frames were recorded"})
            uploads._remove(rec.path)
            return
        if rec.error:
            logger.warning("Recording %s ended early: %s (%d frames kept)", rec.opening_id, rec.error, rec.frames)
        # 2026-11-11: a failed upload keeps the clip for retry (uploads.py) instead of deleting it.
        uploads.settle(rec.opening_id, rec.path, rec.seconds, upload_recording, send)

    logger.info("Recording opening %s on camera %d for up to %d s", opening_id, camera_index, max_seconds)
    recorder.start(opening_id, int(camera_index), max_seconds, on_started=on_started, on_done=on_done)


# ── WebSocket session ─────────────────────────────────────────────────────────

def upload_recording(opening_id: str, path: str, seconds: float) -> int:
    """uploads.Upload: POST one clip to the API with the camera key."""
    rec = Recording(opening_id=opening_id, camera_index=-1, path=path, max_seconds=0)
    rec.seconds = seconds
    return upload_clip(http_base(WS_URL), CAMERA_WS_SECRET, rec)


def cameras_message() -> dict:
    """CAMERA_CONNECTED: `cameras` keeps its meaning (the cameras found now); `missing` is additive (2026-11-11)."""
    cameras, missing = camera_manager.report() if camera_manager else ([], [])
    return {"type": "CAMERA_CONNECTED", "cameras": cameras, "missing": missing}


async def send_cameras(ws) -> None:
    await ws.send(json.dumps(cameras_message()))


def capture_error_text(camera_index: int) -> str:
    """What the admin's Test camera shows: a missing or unknown camera says so, instead of a generic read failure."""
    cameras, missing = camera_manager.report() if camera_manager else ([], [])
    if any(m["index"] == camera_index for m in missing):
        return f"Camera {camera_index} is missing: unplugged, or moved to another USB port"
    if not any(c["index"] == camera_index for c in cameras):
        return f"There is no camera {camera_index} on the kiosk PC ({len(cameras)} found)"
    return f"Camera {camera_index} gave no picture: in use by the kiosk screen, or not working"


async def run_session() -> None:
    """Single WebSocket session — exits on close; caller reconnects."""
    url = get_ws_url()
    logger.info("Connecting to %s …", url.split("?")[0])  # hide secret in log

    async with websockets.connect(
        url,
        ping_interval=PING_INTERVAL,  # a missing pong closes a half-open socket (the API's `ws` answers pings itself)
        ping_timeout=PING_TIMEOUT,
        open_timeout=20,
        close_timeout=CLOSE_TIMEOUT,  # on a dead link the close frame never comes: worst case PING_INTERVAL + PING_TIMEOUT + this
    ) as ws:
        logger.info("Connected to server")
        global current_ws
        current_ws = ws

        # Fresh scan per session: a camera plugged in (or freed) since the last one is found
        # without restarting the service. Off the loop: it takes ~1 s per camera.
        global _sessions
        if camera_manager and _sessions > 0:  # startup already scanned for the first one
            await asyncio.to_thread(camera_manager.rescan)
        _sessions += 1

        # Announce detected cameras
        await send_cameras(ws)

        # Run message loop + heartbeat concurrently
        async def recv_loop():
            async for raw in ws:
                await handle_message(ws, raw)

        async def heartbeat_loop():
            while True:
                await asyncio.sleep(HEARTBEAT_INTERVAL)
                await ws.send(json.dumps({"type": "HEARTBEAT"}))

        async def rescan_loop():
            # Idle rescan: listing devices opens no camera, but never during a recording all the same.
            while True:
                await asyncio.sleep(CAMERA_RESCAN_SECONDS)
                if camera_manager and not (recorder and recorder.any_recording()):
                    if await asyncio.to_thread(camera_manager.rescan, False):
                        await send_cameras(ws)

        loop = asyncio.get_running_loop()

        def send_now(payload: dict) -> None:
            asyncio.run_coroutine_threadsafe(ws.send(json.dumps(payload)), loop)

        async def pending_loop():
            # Clips whose upload failed (uploads.py): retried now and then while connected.
            while True:
                await asyncio.to_thread(uploads.retry_pending, upload_recording, send_now)
                await asyncio.sleep(uploads.PENDING_RETRY_SECONDS)

        recv_task = asyncio.create_task(recv_loop())
        hb_task = asyncio.create_task(heartbeat_loop())
        rescan_task = asyncio.create_task(rescan_loop())
        pending_task = asyncio.create_task(pending_loop())
        shutdown_task = asyncio.create_task(_shutdown.wait())

        done, pending = await asyncio.wait(
            [recv_task, hb_task, rescan_task, pending_task, shutdown_task],
            return_when=asyncio.FIRST_COMPLETED,
        )

        for task in pending:
            task.cancel()

        if shutdown_task in done:
            await ws.close()
            raise SystemExit(0)

        # If recv_task or hb_task finished, the connection dropped
        for task in done:
            if task.exception():
                raise task.exception()


# ── Main loop with reconnect ──────────────────────────────────────────────────

_sessions = 0


async def main() -> None:
    global camera_manager, recorder

    logger.info("=" * 60)
    logger.info("  UniThrift Camera Server")
    logger.info("=" * 60)

    # Detect cameras once at startup
    camera_manager = CameraManager()
    recorder = Recorder(open_camera=camera_manager.open_stream)

    if not camera_manager.cameras:
        logger.warning("No USB cameras detected! Check connections and try again.")
        logger.warning("The server will still connect and wait — plug in cameras and restart.")

    # Graceful shutdown on Ctrl+C / SIGTERM
    def request_shutdown(*_):
        logger.info("Shutdown requested …")
        _shutdown.set()

    signal.signal(signal.SIGINT, request_shutdown)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, request_shutdown)

    # Reconnect loop
    while not _shutdown.is_set():
        try:
            await run_session()
        except SystemExit:
            break
        except (ConnectionClosed, WebSocketException, OSError) as exc:
            logger.warning("Connection lost: %s", exc)
        except Exception as exc:
            logger.error("Unexpected error: %s", exc, exc_info=True)

        if not _shutdown.is_set():
            logger.info("Reconnecting in %d s …", RECONNECT_DELAY)
            try:
                await asyncio.wait_for(_shutdown.wait(), timeout=RECONNECT_DELAY)
            except asyncio.TimeoutError:
                pass

    if camera_manager:
        if recorder:
            recorder.stop_all()
        camera_manager.release()

    logger.info("Camera server stopped.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except SystemExit:
        sys.exit(0)
