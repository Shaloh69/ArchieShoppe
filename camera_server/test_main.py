"""
Tests for main.py's link handling (2026-11-11, the live 13-minute half-open socket). No cameras needed.

    py -m unittest discover -s camera_server -p "test_*.py" -v      (from the repo root)

- A link that goes silent (a TCP proxy that stops forwarding but keeps both sockets open: what an API restart or a Wi-Fi blip
  left behind) ends the session within PING_INTERVAL + PING_TIMEOUT + CLOSE_TIMEOUT (45 s live), so the reconnect loop takes over. Before the fix
  (ping_interval=None, a send-only HEARTBEAT) the session sat on it until Windows timed out the socket (~13 min measured).
- CAMERA_CONNECTED carries `cameras` as before plus the additive `missing`.
- A failed capture's error says whether the camera is missing, unknown, or gave no picture.
"""

import asyncio
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import websockets  # noqa: E402

import main  # noqa: E402


class SilentProxy:
    """Forwards TCP both ways until `freeze()`, then swallows everything while keeping the sockets open."""

    def __init__(self, target_port: int):
        self.target_port = target_port
        self.frozen = False
        self.server = None

    async def start(self) -> int:
        self.server = await asyncio.start_server(self._handle, "127.0.0.1", 0)
        return self.server.sockets[0].getsockname()[1]

    def freeze(self):
        self.frozen = True

    async def _pipe(self, reader, writer):
        try:
            while True:
                data = await reader.read(65536)
                if not data:
                    break
                if not self.frozen:
                    writer.write(data)
                    await writer.drain()
        except (ConnectionError, asyncio.CancelledError):
            pass

    async def _handle(self, client_reader, client_writer):
        up_reader, up_writer = await asyncio.open_connection("127.0.0.1", self.target_port)
        await asyncio.gather(self._pipe(client_reader, up_writer), self._pipe(up_reader, client_writer), return_exceptions=True)

    def close(self):
        if self.server:
            self.server.close()


class HalfOpenLink(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.received = []

        async def api(ws, *_):  # the API: records what the camera server sends; the library answers pings by itself
            try:
                async for raw in ws:
                    self.received.append(json.loads(raw))
            except websockets.ConnectionClosed:
                pass

        self.api = await websockets.serve(api, "127.0.0.1", 0)
        api_port = list(self.api.sockets)[0].getsockname()[1]
        self.proxy = SilentProxy(api_port)
        port = await self.proxy.start()
        self.saved = (main.get_ws_url, main.PING_INTERVAL, main.PING_TIMEOUT, main.CLOSE_TIMEOUT, main.camera_manager, main._sessions)
        main.get_ws_url = lambda: f"ws://127.0.0.1:{port}/ws/camera?key=test"
        main.PING_INTERVAL, main.PING_TIMEOUT, main.CLOSE_TIMEOUT = 0.5, 0.5, 0.5
        main.camera_manager = None
        main._sessions = 1

    async def asyncTearDown(self):
        main.get_ws_url, main.PING_INTERVAL, main.PING_TIMEOUT, main.CLOSE_TIMEOUT, main.camera_manager, main._sessions = self.saved
        self.proxy.close()
        self.api.close()

    async def test_a_silent_link_ends_the_session_within_seconds(self):
        session = asyncio.create_task(main.run_session())
        await asyncio.sleep(1.5)  # several pings answered: a healthy link stays up
        self.assertFalse(session.done())
        self.assertEqual(self.received[0], {"type": "CAMERA_CONNECTED", "cameras": [], "missing": []})
        self.proxy.freeze()
        loop = asyncio.get_running_loop()
        began = loop.time()
        with self.assertRaises((websockets.ConnectionClosed, websockets.WebSocketException, OSError, asyncio.TimeoutError)):
            await asyncio.wait_for(session, timeout=8)
        self.assertLess(loop.time() - began, 5)


class FakeManager:
    def __init__(self, cameras, missing):
        self._report = (cameras, missing)

    def report(self):
        return self._report


class Messages(unittest.TestCase):
    def setUp(self):
        self.saved = main.camera_manager

    def tearDown(self):
        main.camera_manager = self.saved

    def test_camera_connected_keeps_cameras_and_adds_missing(self):
        main.camera_manager = FakeManager([{"index": 0, "name": "cam", "key": "usb#a", "movedAt": None}], [{"index": 4, "name": "cam", "key": "usb#b", "since": "t"}])
        msg = main.cameras_message()
        self.assertEqual(msg["type"], "CAMERA_CONNECTED")
        self.assertEqual([c["index"] for c in msg["cameras"]], [0])
        self.assertEqual([c["index"] for c in msg["missing"]], [4])

    def test_capture_error_says_why(self):
        main.camera_manager = FakeManager([{"index": 0, "name": "cam"}], [{"index": 4, "name": "cam", "key": "k", "since": "t"}])
        self.assertIn("missing", main.capture_error_text(4))
        self.assertIn("no camera 7", main.capture_error_text(7))
        self.assertIn("gave no picture", main.capture_error_text(0))


if __name__ == "__main__":
    unittest.main()
