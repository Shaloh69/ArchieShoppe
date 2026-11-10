"""
Unit tests for recorder.py (Phase 5E E4.2) with a fake capture, writer and clock: no cameras needed.

    py -m unittest camera_server/test_recorder.py -v      (from the repo root)

What they pin: frames are written at 640x480 until max_seconds and the clip is reported once, with its seconds; stop() ends a
recording early; a second recording on the same camera stops the first (both delivered); a capture while recording answers from
the latest frame; a camera that will not open, or never sends a frame, is reported as an error with nothing recorded; the
multipart body and the API's HTTP origin are built as the API expects.
"""

import os
import sys
import threading
import time
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import recorder as rmod  # noqa: E402


class FakeClock:
    """Advances 0.1 s on every read, so a 10-fps loop sees time pass without sleeping."""

    def __init__(self):
        self.t = 0.0
        self.lock = threading.Lock()

    def __call__(self):
        with self.lock:
            self.t += 0.05
            return self.t


class FakeCap:
    def __init__(self, frames=True, size=(480, 640)):
        self.frames, self.size, self.released, self.props = frames, size, False, {}

    def set(self, prop, value):
        self.props[prop] = value
        return True

    def read(self):
        if not self.frames:
            return False, None
        return True, np.full((self.size[0], self.size[1], 3), 90, dtype=np.uint8)

    def release(self):
        self.released = True


class FakeWriter:
    instances = []

    def __init__(self, path, fourcc, fps, size):
        self.path, self.fps, self.size, self.written, self.released = path, fps, size, [], False
        FakeWriter.instances.append(self)

    def write(self, frame):
        self.written.append(frame.shape)

    def release(self):
        self.released = True


def make(open_camera, tmp):
    FakeWriter.instances = []
    return rmod.Recorder(open_camera=open_camera, writer_factory=FakeWriter, clock=FakeClock(), sleep=lambda s: time.sleep(0.0005), out_dir=tmp)


class RecorderTests(unittest.TestCase):
    def setUp(self):
        import tempfile

        self.tmp = tempfile.mkdtemp()

    def _wait(self, done, n=1, timeout=10):
        end = time.time() + timeout
        while len(done) < n and time.time() < end:
            time.sleep(0.01)
        self.assertGreaterEqual(len(done), n, "recording never finished")

    def test_records_until_max_seconds_at_640x480_and_reports_once(self):
        cap = FakeCap(size=(720, 1280))
        rec = make(lambda idx: cap, self.tmp)
        started, done = [], []
        rec.start("op-1", 2, max_seconds=2, on_started=started.append, on_done=done.append)
        self._wait(done)
        r = done[0]
        self.assertEqual(started, ["op-1"])
        self.assertIsNone(r.error)
        self.assertGreater(r.frames, 0)
        self.assertGreaterEqual(r.seconds, 2.0)
        self.assertLess(r.seconds, 2.5)
        w = FakeWriter.instances[0]
        self.assertEqual((w.fps, w.size), (10, (640, 480)))
        self.assertTrue(all(shape == (480, 640, 3) for shape in w.written))  # resized from 1280x720
        self.assertTrue(w.released and cap.released)
        self.assertFalse(rec.is_recording(2))
        self.assertEqual(len(done), 1)

    def test_max_seconds_is_capped_at_ten_minutes(self):
        rec = make(lambda idx: FakeCap(), self.tmp)
        r = rec.start("op-cap", 0, max_seconds=99999)
        self.assertEqual(r.max_seconds, 600)
        rec.stop("op-cap")
        r.thread.join(5)

    def test_stop_ends_early_and_capture_answers_from_the_latest_frame(self):
        rec = make(lambda idx: FakeCap(), self.tmp)
        done = []
        r = rec.start("op-2", 1, max_seconds=600, on_done=done.append)
        end = time.time() + 5
        while r.frames < 3 and time.time() < end:
            time.sleep(0.01)
        self.assertTrue(rec.is_recording(1))
        jpeg = rec.latest_jpeg(1)
        self.assertTrue(jpeg and len(jpeg) > 20)
        self.assertIsNone(rec.latest_jpeg(4))  # not recording
        self.assertTrue(rec.stop("op-2"))
        self._wait(done)
        self.assertLess(done[0].seconds, 600)
        self.assertFalse(rec.stop("op-unknown"))

    def test_second_recording_on_the_same_camera_stops_the_first(self):
        rec = make(lambda idx: FakeCap(), self.tmp)
        done = []
        rec.start("op-a", 3, max_seconds=600, on_done=done.append)
        time.sleep(0.05)
        rec.start("op-b", 3, max_seconds=1, on_done=done.append)
        self._wait(done, 2)
        self.assertEqual(sorted(r.opening_id for r in done), ["op-a", "op-b"])

    def test_camera_that_will_not_open_or_sends_nothing_is_an_error(self):
        rec = make(lambda idx: None, self.tmp)
        done, started = [], []
        rec.start("op-x", 5, on_started=started.append, on_done=done.append)
        self._wait(done)
        self.assertEqual(started, [])
        self.assertIn("could not be opened", done[0].error)
        self.assertEqual(done[0].frames, 0)

        rec2 = make(lambda idx: FakeCap(frames=False), self.tmp)
        done2 = []
        rec2.start("op-y", 5, on_done=done2.append)
        self._wait(done2)
        self.assertEqual(done2[0].frames, 0)
        self.assertIn("stopped sending frames", done2[0].error)


class PauseTests(unittest.TestCase):
    """2026-11-11: with five cameras streaming the sixth cannot capture (USB bandwidth); recordings let go for a capture."""

    def setUp(self):
        import tempfile

        self.tmp = tempfile.mkdtemp()

    def _frames(self, r, n, timeout=5):
        end = time.time() + timeout
        while r.frames < n and time.time() < end:
            time.sleep(0.005)
        self.assertGreaterEqual(r.frames, n)

    def test_recordings_release_their_cameras_for_a_capture_then_go_on_in_the_same_clip(self):
        opened = []

        def open_camera(idx):
            cap = FakeCap()
            opened.append((idx, cap))
            return cap

        rec = make(open_camera, self.tmp)
        done = []
        a = rec.start("op-a", 0, max_seconds=600, on_done=done.append)
        b = rec.start("op-b", 1, max_seconds=600, on_done=done.append)
        self._frames(a, 3)
        self._frames(b, 3)

        def capture():
            # Every camera that was recording is released while the capture runs.
            return [(idx, cap.released) for idx, cap in opened]

        seen = rec.paused(capture)
        self.assertEqual(sorted(seen), [(0, True), (1, True)])
        before = (a.frames, b.frames)
        self._frames(a, before[0] + 3)
        self._frames(b, before[1] + 3)
        self.assertEqual((a.pauses, b.pauses), (1, 1))
        self.assertEqual(sorted(idx for idx, _ in opened), [0, 0, 1, 1])  # reopened once each
        self.assertEqual(len(FakeWriter.instances), 2)  # one clip per recording, kept across the pause
        rec.stop("op-a")
        rec.stop("op-b")
        end = time.time() + 5
        while len(done) < 2 and time.time() < end:
            time.sleep(0.01)
        self.assertEqual(sorted(r.opening_id for r in done), ["op-a", "op-b"])
        self.assertTrue(all(r.error is None for r in done))

    def test_a_camera_that_will_not_reopen_ends_its_recording_with_the_frames_it_has(self):
        calls = []

        def open_camera(idx):
            calls.append(idx)
            return FakeCap() if len(calls) == 1 else None

        rec = make(open_camera, self.tmp)
        done = []
        r = rec.start("op-c", 2, max_seconds=600, on_done=done.append)
        self._frames(r, 3)
        self.assertEqual(rec.paused(lambda: "photo"), "photo")
        end = time.time() + 5
        while not done and time.time() < end:
            time.sleep(0.01)
        self.assertIn("could not be reopened", done[0].error)
        self.assertGreater(done[0].frames, 0)  # still uploaded by main.py (frames > 0)

    def test_paused_with_nothing_recording_just_runs(self):
        rec = make(lambda idx: FakeCap(), self.tmp)
        self.assertEqual(rec.paused(lambda: 42), 42)
        self.assertFalse(rec.any_recording())


class HelperTests(unittest.TestCase):
    def test_http_base(self):
        self.assertEqual(rmod.http_base("ws://localhost:3001"), "http://localhost:3001")
        self.assertEqual(rmod.http_base("wss://api.example.com/"), "https://api.example.com")

    def test_multipart_body(self):
        body, ctype = rmod.multipart_body({"seconds": "42"}, "video", "clip.avi", b"DATA", "video/x-msvideo")
        boundary = ctype.split("boundary=")[1]
        self.assertTrue(ctype.startswith("multipart/form-data; boundary="))
        text = body.decode("latin-1")
        self.assertIn('name="seconds"\r\n\r\n42\r\n', text)
        self.assertIn('name="video"; filename="clip.avi"\r\nContent-Type: video/x-msvideo\r\n\r\nDATA\r\n', text)
        self.assertTrue(text.endswith(f"--{boundary}--\r\n"))


if __name__ == "__main__":
    unittest.main()
