"""
Unit tests for uploads.py (2026-11-11: a recording lost to a network blip mid-upload). No network, no API.

    py -m unittest discover -s camera_server -p "test_*.py" -v      (from the repo root)

What they pin: 200 removes the clip; a network error or a 5xx keeps it in pending_uploads with its opening id and seconds, and
tells the API nothing yet; a retry that lands removes it; a clip still failing after GIVE_UP_HOURS is reported RECORDING_ERROR
and removed; a 4xx (opening unknown, recording deleted) is reported at once and removed; stray files are left alone.
"""

import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import uploads  # noqa: E402


def clip(directory: str, name: str = "rec.webm") -> str:
    path = os.path.join(directory, name)
    with open(path, "wb") as fh:
        fh.write(b"webm-bytes")
    return path


class Settle(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.pending = os.path.join(self.tmp, "pending")
        self.sent = []

    def test_uploaded_clip_is_removed(self):
        path = clip(self.tmp)
        self.assertEqual(uploads.settle("op1", path, 12.4, lambda *_: 200, self.sent.append, self.pending), "uploaded")
        self.assertFalse(os.path.exists(path))
        self.assertEqual(self.sent, [])

    def test_network_error_keeps_the_clip_for_retry_and_tells_nobody_yet(self):
        for status in (0, 502):
            path = clip(self.tmp, f"r{status}.webm")
            self.assertEqual(uploads.settle(f"op{status}", path, 37.6, lambda *_, s=status: s, self.sent.append, self.pending), "pending")
            self.assertFalse(os.path.exists(path))
            self.assertTrue(os.path.exists(os.path.join(self.pending, f"op{status}__38.webm")))
        self.assertEqual(self.sent, [])

    def test_a_refusal_is_reported_and_removed(self):
        path = clip(self.tmp)
        self.assertEqual(uploads.settle("op4", path, 5, lambda *_: 404, self.sent.append, self.pending), "failed")
        self.assertFalse(os.path.exists(path))
        self.assertEqual(self.sent, [{"type": "RECORDING_ERROR", "openingId": "op4", "error": "Upload refused (HTTP 404)"}])


class Retry(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.sent = []

    def test_retry_uploads_with_the_right_opening_and_seconds_then_removes(self):
        clip(self.tmp, "cmabc__41.webm")
        calls = []
        out = uploads.retry_pending(lambda oid, path, secs: calls.append((oid, secs, os.path.basename(path))) or 200, self.sent.append, self.tmp)
        self.assertEqual(out, {"cmabc__41.webm": "uploaded"})
        self.assertEqual(calls, [("cmabc", 41.0, "cmabc__41.webm")])
        self.assertEqual(os.listdir(self.tmp), [])

    def test_still_failing_stays_until_it_is_too_old_then_gives_up(self):
        path = clip(self.tmp, "cmold__9.webm")
        self.assertEqual(uploads.retry_pending(lambda *_: 0, self.sent.append, self.tmp), {"cmold__9.webm": "pending"})
        self.assertTrue(os.path.exists(path))
        later = time.time() + (uploads.GIVE_UP_HOURS + 1) * 3600
        self.assertEqual(uploads.retry_pending(lambda *_: 0, self.sent.append, self.tmp, now=lambda: later), {"cmold__9.webm": "gave-up"})
        self.assertFalse(os.path.exists(path))
        self.assertEqual(self.sent[0]["openingId"], "cmold")

    def test_a_refusal_on_retry_is_reported_and_stray_files_are_ignored(self):
        clip(self.tmp, "cmgone__3.webm")
        clip(self.tmp, "notes.txt")
        out = uploads.retry_pending(lambda *_: 409, self.sent.append, self.tmp)
        self.assertEqual(out, {"cmgone__3.webm": "failed"})
        self.assertEqual(os.listdir(self.tmp), ["notes.txt"])
        self.assertEqual(self.sent[0]["error"], "Upload refused (HTTP 409)")

    def test_no_pending_folder_is_fine(self):
        self.assertEqual(uploads.retry_pending(lambda *_: 200, self.sent.append, os.path.join(self.tmp, "none")), {})


if __name__ == "__main__":
    unittest.main()
