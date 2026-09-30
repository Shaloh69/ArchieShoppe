"""
Unit tests for the pure parts of the bridge: framing, noise tolerance, and the rule about
which frames may reach the server. No serial port, no network.

    python -m unittest infra/kiosk/test_bridge_unit.py -v      (from the repo root)
    python infra/kiosk/test_bridge_unit.py

The end-to-end path (pretend board <-> bridge <-> the real API) is
qa/tests/api-audit/bridge-e2e.spec.ts.
"""

import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unithrift_bridge as b  # noqa: E402


class ParseBoardLine(unittest.TestCase):
    def test_reads_a_well_formed_line(self):
        obj = b.parse_board_line('UT>{"type":"DOOR_STATE","slotId":"S-01","doorState":"OPEN"}')
        self.assertEqual(obj, {"type": "DOOR_STATE", "slotId": "S-01", "doorState": "OPEN"})

    def test_ordinary_log_output_is_ignored(self):
        for noise in ["[door] S-01 -> OPEN", "", "ets Jul 29 2019 12:21:46", "rst:0x1 (POWERON_RESET)"]:
            self.assertIsNone(b.parse_board_line(noise), noise)

    def test_tolerates_junk_before_the_prefix(self):
        # A log line without a trailing newline glued onto ours, or a half-received earlier line.
        obj = b.parse_board_line('[door] S-02 -> CLOSEDUT>{"type":"HEARTBEAT","uptime":5}')
        self.assertEqual(obj["type"], "HEARTBEAT")

    def test_a_line_cut_short_by_a_reset_is_dropped_not_crashed_on(self):
        self.assertIsNone(b.parse_board_line('UT>{"type":"HEARTBEAT","upti'))

    def test_json_that_is_not_a_typed_object_is_rejected(self):
        for bad in ['UT>[1,2,3]', 'UT>"hello"', 'UT>42', 'UT>{"no_type":true}', 'UT>{"type":7}', 'UT>null']:
            self.assertIsNone(b.parse_board_line(bad), bad)


class EncodeForBoard(unittest.TestCase):
    def test_one_line_with_the_rx_prefix(self):
        raw = b.encode_for_board({"type": "UNLOCK_SLOT", "slotId": "S-03"})
        self.assertTrue(raw.startswith(b"UT<"))
        self.assertTrue(raw.endswith(b"\n"))
        self.assertEqual(raw.count(b"\n"), 1, "exactly one newline, at the end")
        self.assertEqual(json.loads(raw[3:]), {"type": "UNLOCK_SLOT", "slotId": "S-03"})

    def test_text_containing_newlines_cannot_split_the_frame(self):
        # A newline inside a value would end the frame early and corrupt this one AND the next;
        # json.dumps escapes it, and this test pins that.
        raw = b.encode_for_board({"type": "X", "detail": "line one\nline two\r\nline three"})
        self.assertEqual(raw.count(b"\n"), 1)
        self.assertEqual(json.loads(raw[3:])["detail"], "line one\nline two\r\nline three")

    def test_non_ascii_survives_as_escapes(self):
        raw = b.encode_for_board({"type": "X", "detail": "café ₱"})
        raw.decode("ascii")  # must not raise: the board reads plain bytes
        self.assertEqual(json.loads(raw[3:])["detail"], "café ₱")

    def test_compact_so_it_fits_the_boards_line_buffer(self):
        raw = b.encode_for_board({"type": "UNLOCK_SLOT", "slotId": "S-01"})
        self.assertNotIn(b" ", raw, "no padding spaces")
        self.assertLess(len(raw), 512, "the board drops lines over LINK_MAX_LINE")


class LinkLayerRule(unittest.TestCase):
    def test_link_frames_are_never_forwarded(self):
        for t in ["LINK_STATE", "LINK_STATUS_REQUEST", "LINK_HELLO", "LINK_ANYTHING_NEW"]:
            self.assertTrue(b.is_link_layer({"type": t}), t)

    def test_real_protocol_frames_are_forwarded(self):
        for t in ["DOOR_STATE", "HEARTBEAT", "STATUS_REPORT", "LOCKER_ERROR", "PERSONAL_CODE_ENTERED"]:
            self.assertFalse(b.is_link_layer({"type": t}), t)

    def test_only_audit_events_are_replayed_after_an_outage(self):
        # PERSONAL_CODE_ENTERED expects an immediate answer, so replaying it minutes later would
        # be wrong; heartbeats and status are stale the moment the link drops.
        self.assertEqual(b.REPLAYABLE_TYPES, {"DOOR_STATE", "LOCKER_ERROR"})


class Handshake(unittest.TestCase):
    def test_the_secret_travels_in_a_header_never_in_the_url(self):
        # Query strings end up in access logs and proxy logs; headers do not.
        import inspect
        src = inspect.getsource(b.Bridge.ws_loop)
        self.assertIn('Authorization: Bearer', src)
        self.assertNotIn('?key=', src)
        self.assertNotIn('&key=', src)


if __name__ == "__main__":
    unittest.main(verbosity=2)
