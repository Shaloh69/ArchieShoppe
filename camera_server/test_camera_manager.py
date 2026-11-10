"""
Unit tests for camera_manager with a fake cv2.VideoCapture (no cameras needed).

    py -m unittest camera_server/test_camera_manager.py -v      (from the repo root)

What they pin (2026-11-08): the scan stops past the last camera instead of probing every index;
an index DirectShow will not read is found with Media Foundation; a capture that gets no frame
at 1280x720 retries at the default size, then with the next backend; an unknown index or a dead
camera returns None instead of raising.
"""

import base64
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2  # noqa: E402
import camera_manager as cm  # noqa: E402

DSHOW, MSMF = cm._BACKENDS["dshow"], cm._BACKENDS["msmf"]
FRAME = np.full((8, 8, 3), 128, dtype=np.uint8)


class FakeCap:
    def __init__(self, world, idx, backend):
        self.world, self.idx, self.backend = world, idx, backend
        self.props = {}
        world.opened.append((idx, backend))

    def isOpened(self):
        return (self.idx, self.backend) in self.world.opens

    def set(self, prop, value):
        self.props[prop] = value
        return True

    def read(self):
        rule = self.world.reads.get((self.idx, self.backend), "ok")
        sized = self.props.get(cv2.CAP_PROP_FRAME_WIDTH) is not None
        if rule == "ok" or (rule == "default-size-only" and not sized):
            return True, FRAME
        return False, None

    def release(self):
        pass


class World:
    """opens: (idx, backend) pairs that open; reads: per pair "ok" | "never" | "default-size-only"."""

    def __init__(self, opens, reads=None):
        self.opens = set(opens)
        self.reads = reads or {}
        self.opened = []

    def capture(self, idx, backend):
        return FakeCap(self, idx, backend)


def manager(world):
    # The legacy probe by index (devices cannot be listed): what these tests pinned on 2026-11-08.
    return cm.CameraManager(video_capture=world.capture, sleep=lambda _s: None, enumerate_devices=lambda: None, map_path=None)


class Detection(unittest.TestCase):
    def test_six_dshow_cameras_and_the_scan_stops_past_the_last(self):
        world = World({(i, DSHOW) for i in range(6)})
        m = manager(world)
        self.assertEqual([c.index for c in m.cameras], list(range(6)))
        probed = {idx for idx, _ in world.opened}
        # 6 and 7 are the two misses that stop the scan; 8 and 9 are never opened.
        self.assertNotIn(8, probed)
        self.assertNotIn(9, probed)

    def test_an_index_dshow_will_not_read_is_found_with_msmf(self):
        world = World({(0, DSHOW), (1, DSHOW), (1, MSMF)}, reads={(1, DSHOW): "never"})
        m = manager(world)
        self.assertEqual([(c.index, c.backend) for c in m.cameras], [(0, "dshow"), (1, "msmf")])

    def test_no_cameras_still_scans_every_index(self):
        world = World(set())
        self.assertEqual(manager(world).cameras, [])
        self.assertEqual({idx for idx, _ in world.opened}, set(range(cm.MAX_CAMERAS)))


class Capture(unittest.TestCase):
    def test_returns_a_jpeg(self):
        m = manager(World({(0, DSHOW)}))
        data = m.capture(0)
        self.assertIsNotNone(data)
        self.assertEqual(base64.b64decode(data)[:2], b"\xff\xd8")  # JPEG SOI

    def test_no_frame_at_1280x720_retries_at_the_default_size(self):
        world = World({(0, DSHOW)})
        m = manager(world)
        world.reads[(0, DSHOW)] = "default-size-only"
        self.assertIsNotNone(m.capture(0))

    def test_dshow_stops_giving_frames_then_msmf_takes_it(self):
        world = World({(0, DSHOW), (0, MSMF)})
        m = manager(world)
        world.reads[(0, DSHOW)] = "never"
        self.assertIsNotNone(m.capture(0))
        self.assertEqual(m.cameras[0].backend, "msmf")

    def test_unknown_index_and_dead_camera_return_none(self):
        world = World({(0, DSHOW)})
        m = manager(world)
        self.assertIsNone(m.capture(5))
        world.opens.clear()
        self.assertIsNone(m.capture(0))

    def test_mjpg_is_requested(self):
        seen = []
        world = World({(0, DSHOW)})

        def capture(idx, backend):
            cap = world.capture(idx, backend)
            seen.append(cap)
            return cap

        m = cm.CameraManager(video_capture=capture, sleep=lambda _s: None, enumerate_devices=lambda: None, map_path=None)
        m.capture(0)
        self.assertEqual(seen[-1].props.get(cv2.CAP_PROP_FOURCC), cv2.VideoWriter_fourcc(*"MJPG"))


if __name__ == "__main__":
    unittest.main()
