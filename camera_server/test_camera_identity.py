"""
Unit tests for cameras known by USB device key (2026-11-11, docs/decisions/camera-identity-by-usb-path.md). No cameras needed.

    py -m unittest discover -s camera_server -p "test_*.py" -v      (from the repo root)

What they pin:
- device_paths: the key both backends share; merge() keeps each backend's own index (the kiosk PC's real orders, 2026-11-11);
- camera_map.reconcile(): seeded in DirectShow order; a listed camera keeps its number whatever its index; a camera on a new
  port while a mapped one is gone takes its number and gets movedAt; missing only after two scans; a new camera gets the next
  free number; the map survives a restart (camera_map.json) and a broken file is kept as .bad;
- CameraManager: a capture of camera N opens N's OWN index on each backend (never "the same number on the other backend", the
  live bug); a moved camera is found before the capture opens anything; a missing camera captures nothing and says so.
"""

import json
import os
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2  # noqa: E402
import camera_manager as cm  # noqa: E402
import camera_map  # noqa: E402
from device_paths import Device, device_key, merge  # noqa: E402

DSHOW, MSMF = cm._BACKENDS["dshow"], cm._BACKENDS["msmf"]
FRAME = np.full((8, 8, 3), 128, dtype=np.uint8)
GUID_DSHOW = "{65e8773d-8f56-11d0-a3b9-00a0c9223196}"
GUID_MSMF = "{e5323777-f976-4f5b-9b55-b94699c46e44}"


def path(key: str, guid: str) -> str:
    return "\\\\?\\" + key + "#" + guid + "\\global"


# The six cameras as the kiosk PC listed them on 2026-11-11 (DirectShow order, then Media Foundation order).
K = [
    "usb#vid_32e6&pid_9211&mi_00#7&172cc692&0&0000",
    "usb#vid_32e6&pid_9211&mi_00#8&182147d8&0&0000",
    "usb#vid_32e6&pid_9211&mi_00#6&de5fdaa&0&0000",
    "usb#vid_32e6&pid_9211&mi_00#8&1f9df1b&0&0000",
    "usb#vid_0c45&pid_6388&mi_00#7&98f1776&0&0000",
    "usb#vid_32e6&pid_9211&mi_00#7&1055dd5&0&0000",
]
KIOSK_DSHOW = [(path(k, GUID_DSHOW), "icspring camera") for k in K]
KIOSK_MSMF = [(path(K[i], GUID_MSMF), "icspring camera") for i in (3, 4, 0, 1, 2, 5)]


class DevicePaths(unittest.TestCase):
    def test_key_is_shared_by_both_backends(self):
        self.assertEqual(device_key(path(K[0], GUID_DSHOW)), K[0])
        self.assertEqual(device_key(path(K[0], GUID_MSMF)), K[0])
        self.assertEqual(device_key("\\\\?\\USB#VID_32E6&PID_9211&MI_00#7&172CC692&0&0000#" + GUID_DSHOW + "\\global"), K[0])
        self.assertIsNone(device_key(None))
        self.assertIsNone(device_key(""))

    def test_merge_keeps_each_backends_own_index(self):
        devices = merge(KIOSK_DSHOW, KIOSK_MSMF)
        self.assertEqual([d.key for d in devices], K)
        self.assertEqual([(d.dshow, d.msmf) for d in devices], [(0, 2), (1, 3), (2, 4), (3, 0), (4, 1), (5, 5)])

    def test_a_virtual_camera_without_a_path_still_counts_for_the_indices_after_it(self):
        devices = merge([(None, "OBS Virtual Camera"), (path(K[0], GUID_DSHOW), "cam")], [(path(K[0], GUID_MSMF), "cam")])
        self.assertEqual([(d.key, d.dshow, d.msmf) for d in devices], [(K[0], 1, 0)])

    def test_a_camera_only_one_backend_lists(self):
        devices = merge([], [(path(K[2], GUID_MSMF), "cam")])
        self.assertEqual([(d.key, d.dshow, d.msmf) for d in devices], [(K[2], None, 0)])


def dev(i, dshow=None, msmf=None, key=None):
    return Device(key=key or K[i], name="cam", dshow=dshow, msmf=msmf)


class Reconcile(unittest.TestCase):
    def seeded(self):
        return camera_map.reconcile([], merge(KIOSK_DSHOW, KIOSK_MSMF), "t0").entries

    def test_first_scan_numbers_cameras_in_directshow_order(self):
        entries = self.seeded()
        self.assertEqual([(e.index, e.key) for e in entries], list(enumerate(K)))
        self.assertTrue(all(e.moved_at is None for e in entries))

    def test_a_listed_camera_keeps_its_number_whatever_its_index_is_now(self):
        entries = self.seeded()
        shuffled = [dev(5, 0, 0), dev(0, 1, 1), dev(1, 2, 2), dev(2, 3, 3), dev(3, 4, 4), dev(4, 5, 5)]
        r = camera_map.reconcile(entries, shuffled, "t1")
        self.assertEqual([(e.index, e.key) for e in r.entries], list(enumerate(K)))
        self.assertEqual([(e.dshow, e.msmf) for e in r.entries], [(1, 1), (2, 2), (3, 3), (4, 4), (5, 5), (0, 0)])
        self.assertEqual(r.changes, [])

    def test_a_camera_moved_to_another_port_keeps_its_number_and_is_flagged(self):
        entries = self.seeded()
        moved = "usb#vid_32e6&pid_9211&mi_00#9&aaaa&0&0000"
        devices = [dev(i, i, i) for i in range(6) if i != 2] + [dev(2, 5, 5, key=moved)]
        r = camera_map.reconcile(entries, devices, "t1")
        e2 = r.entries[2]
        self.assertEqual((e2.index, e2.key, e2.previous_key, e2.moved_at), (2, moved, K[2], "t1"))
        self.assertTrue(e2.present)
        self.assertEqual(len(r.entries), 6)
        self.assertTrue(any("camera 2 moved" in c for c in r.changes))

    def test_missing_only_after_two_scans_in_a_row_then_back(self):
        entries = self.seeded()
        without_4 = [dev(i, i, i) for i in range(6) if i != 4]
        r1 = camera_map.reconcile(entries, without_4, "t1")
        self.assertFalse(r1.entries[4].missing)
        self.assertFalse(r1.entries[4].present)
        r2 = camera_map.reconcile(r1.entries, without_4, "t2")
        self.assertTrue(r2.entries[4].missing)
        self.assertEqual(r2.entries[4].missing_since, "t1")
        r3 = camera_map.reconcile(r2.entries, [dev(i, i, i) for i in range(6)], "t3")
        self.assertTrue(r3.entries[4].present)
        self.assertIsNone(r3.entries[4].moved_at)  # same port: same camera, nothing to re-verify

    def test_a_new_camera_with_nobody_gone_gets_the_next_free_number(self):
        entries = self.seeded()
        extra = "usb#vid_1111&pid_2222&mi_00#7&bbbb&0&0000"
        r = camera_map.reconcile(entries, [dev(i, i, i) for i in range(6)] + [dev(0, 6, 6, key=extra)], "t1")
        self.assertEqual((r.entries[6].index, r.entries[6].key, r.entries[6].moved_at), (6, extra, None))

    def test_numbers_stop_at_nine(self):
        many = [Device(key=f"usb#k{i}", name="cam", dshow=i, msmf=i) for i in range(12)]
        r = camera_map.reconcile([], many, "t0")
        self.assertEqual([e.index for e in r.entries], list(range(10)))

    def test_known_is_not_modified(self):
        entries = self.seeded()
        camera_map.reconcile(entries, [], "t1")
        self.assertTrue(all(e.misses == 0 for e in entries))


class MapFile(unittest.TestCase):
    def test_the_map_survives_a_restart_and_a_broken_one_is_kept(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "camera_map.json")
            entries = camera_map.reconcile([], merge(KIOSK_DSHOW, KIOSK_MSMF), "t0").entries
            entries[3].moved_at = "t9"
            camera_map.save(p, entries)
            back = camera_map.load(p)
            self.assertEqual([(e.index, e.key) for e in back], list(enumerate(K)))
            self.assertEqual(back[3].moved_at, "t9")
            with open(p, "w") as fh:
                fh.write("{not json")
            self.assertEqual(camera_map.load(p), [])
            self.assertTrue(os.path.exists(p + ".bad"))


# ── CameraManager with a fake OpenCV ────────────────────────────────────────────────────────────────────────────────────────

class FakeCap:
    def __init__(self, world, idx, backend):
        self.world, self.idx, self.backend = world, idx, backend
        world.opened.append((idx, backend))

    def isOpened(self):
        return (self.idx, self.backend) in self.world.opens

    def set(self, *_):
        return True

    def read(self):
        if (self.idx, self.backend) in self.world.dead:
            return False, None
        return True, FRAME

    def release(self):
        pass


class Kiosk:
    """Six cameras listed as on the kiosk PC; (idx, backend) opens unless in `dead`."""

    def __init__(self, dshow=KIOSK_DSHOW, msmf=KIOSK_MSMF):
        self.dshow, self.msmf = list(dshow), list(msmf)
        self.dead = set()
        self.opened = []
        self.lists = 0

    @property
    def opens(self):
        return {(i, DSHOW) for i in range(len(self.dshow))} | {(i, MSMF) for i in range(len(self.msmf))}

    def capture(self, idx, backend):
        return FakeCap(self, idx, backend)

    def enumerate(self):
        self.lists += 1
        return merge(self.dshow, self.msmf)


def kiosk_manager(world, map_path=None):
    return cm.CameraManager(video_capture=world.capture, sleep=lambda _s: None, enumerate_devices=world.enumerate, map_path=map_path, now=lambda: "now")


class IdentityCapture(unittest.TestCase):
    def test_scan_opens_no_camera(self):
        world = Kiosk()
        m = kiosk_manager(world)
        self.assertEqual(world.opened, [])
        self.assertEqual([c["index"] for c in m.get_camera_list()], list(range(6)))
        self.assertTrue(m.identified)

    def test_one_backend_failing_falls_back_to_the_same_camera_not_the_same_number(self):
        world = Kiosk()
        m = kiosk_manager(world)
        world.dead.add((3, MSMF))  # camera 1 (MSMF 3) gives nothing on Media Foundation
        world.opened.clear()
        self.assertIsNotNone(m.capture(1))
        # Then DirectShow index 1, camera 1's own; never MSMF index 1, which is camera 4.
        self.assertEqual(world.opened[-1], (1, DSHOW))
        self.assertNotIn((1, MSMF), world.opened)
        world.dead = {(1, DSHOW)}
        m._backend_pref[1] = "dshow"
        m.rescan(probe=False)
        world.opened.clear()
        self.assertIsNotNone(m.capture(1))
        self.assertEqual(world.opened[-1], (3, MSMF))

    def test_a_camera_moved_between_scans_is_captured_where_it_is_now(self):
        world = Kiosk()
        m = kiosk_manager(world)
        # Cameras 0 and 5 swap positions on both backends (re-plugged): camera 0 is now MSMF 5 and DSHOW 5.
        world.dshow[0], world.dshow[5] = world.dshow[5], world.dshow[0]
        world.msmf[2], world.msmf[5] = world.msmf[5], world.msmf[2]
        world.opened.clear()
        self.assertIsNotNone(m.capture(0))
        self.assertEqual(world.opened[0], (5, MSMF))
        world.dead.add((5, MSMF))  # and when Media Foundation gives nothing, DirectShow's index for the SAME camera
        world.opened.clear()
        self.assertIsNotNone(m.capture(0))
        self.assertIn((5, DSHOW), world.opened)
        self.assertNotIn((0, DSHOW), world.opened)

    def test_media_foundation_first_and_always_for_a_recording(self):
        world = Kiosk()
        m = kiosk_manager(world)
        m.capture(1)
        self.assertEqual(world.opened[0], (3, MSMF))  # camera 1 is MSMF 3
        m._backend_pref[1] = "dshow"  # even if DirectShow answered last time
        m.rescan(probe=False)
        world.opened.clear()
        cap = m.open_stream(1)
        self.assertIsNotNone(cap)
        self.assertEqual(world.opened, [(3, MSMF)])

    def test_a_camera_on_a_new_port_keeps_its_number_and_reports_movedAt(self):
        world = Kiosk()
        m = kiosk_manager(world)
        new_key = "usb#vid_32e6&pid_9211&mi_00#9&cccc&0&0000"
        world.dshow[2] = (path(new_key, GUID_DSHOW), "icspring camera")
        world.msmf[4] = (path(new_key, GUID_MSMF), "icspring camera")
        self.assertTrue(m.rescan(probe=False))
        cam2 = next(c for c in m.get_camera_list() if c["index"] == 2)
        self.assertEqual((cam2["key"], cam2["movedAt"]), (new_key, "now"))

    def test_a_missing_camera_captures_nothing_and_is_reported_after_two_scans(self):
        world = Kiosk()
        m = kiosk_manager(world)
        gone = K[4]
        world.dshow = [p for p in world.dshow if gone not in p[0]]
        world.msmf = [p for p in world.msmf if gone not in p[0]]
        world.opened.clear()
        self.assertIsNone(m.capture(4))  # its pre-capture scan is scan 1: not missing yet, but not present either
        self.assertEqual(world.opened, [])  # nothing opened: another camera's index is never tried
        self.assertEqual(m.report()[1], [])
        m.rescan(probe=False)
        cameras, missing = m.report()
        self.assertEqual([c["index"] for c in cameras], [0, 1, 2, 3, 5])
        self.assertEqual([(x["index"], x["key"]) for x in missing], [(4, gone)])

    def test_capture_resolves_indices_before_opening(self):
        world = Kiosk()
        m = kiosk_manager(world)
        before = world.lists
        m.capture(0)
        self.assertGreater(world.lists, before)

    def test_listing_failing_after_identification_keeps_the_last_state_without_probing(self):
        world = Kiosk()
        m = kiosk_manager(world)
        world.enumerate = lambda: None  # noqa: E731
        m._enumerate = world.enumerate
        world.opened.clear()
        m.rescan(probe=True)
        self.assertEqual(world.opened, [])
        self.assertEqual(len(m.get_camera_list()), 6)

    def test_the_map_file_keeps_numbers_across_a_restart_even_if_the_order_changes(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "camera_map.json")
            kiosk_manager(Kiosk(), p)
            with open(p) as fh:
                self.assertEqual([c["key"] for c in json.load(fh)["cameras"]], K)
            reordered = Kiosk(dshow=list(reversed(KIOSK_DSHOW)))
            m = kiosk_manager(reordered, p)
            cam0 = next(c for c in m.cameras if c.index == 0)
            self.assertEqual((cam0.key, cam0.dshow), (K[0], 5))


if __name__ == "__main__":
    unittest.main()
