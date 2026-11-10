"""
camera_server/camera_map.py
---------------------------
Camera numbers that stay attached to one physical camera (2026-11-11, docs/decisions/camera-identity-by-usb-path.md).

The API and the admin speak of "camera N" (locker_slots.cameraIndex, S-0n -> camera n-1 by default). Before this file, N was
OpenCV's index, which Windows renumbers when a camera moves to another USB port, and which DirectShow and Media Foundation
number differently. Now N is an entry in camera_map.json (next to this file, on the kiosk PC only), holding the camera's
device key (device_paths.device_key: its USB port). The map is seeded once in DirectShow order, the order the lockers were
checked against by eye on 2026-11-10, and from then on:

- a mapped camera that is listed again keeps its number, whatever index it has now;
- a camera on a NEW key while a mapped one is gone is the same camera moved to another port: it takes the gone camera's
  number and `movedAt` is set, so the admin re-tests it (several moved at once are paired in number order, which may be wrong:
  that is what the re-test is for);
- a new key with nobody gone gets the next free number (0..MAX_INDEX);
- a mapped camera gone for MISSING_AFTER scans in a row is reported missing (one scan is a USB re-enumeration blip).

reconcile() is a pure function, so test_camera_map.py pins every rule without cameras.
"""

from __future__ import annotations

import json
import logging
import os
from dataclasses import dataclass, field
from typing import Optional

from device_paths import Device

logger = logging.getLogger("camera_map")

MAX_INDEX = 9  # the API's MAX_CAMERA_INDEX
MISSING_AFTER = 2


@dataclass
class Entry:
    index: int
    key: str
    name: str
    moved_at: Optional[str] = None  # ISO time this number was moved to a new key
    previous_key: Optional[str] = None
    misses: int = 0  # consecutive scans without it (not persisted)
    dshow: Optional[int] = None  # its current OpenCV indices (not persisted)
    msmf: Optional[int] = None
    missing_since: Optional[str] = None

    @property
    def missing(self) -> bool:
        return self.misses >= MISSING_AFTER

    @property
    def present(self) -> bool:
        return self.misses == 0


@dataclass
class Result:
    entries: list[Entry]
    changes: list[str] = field(default_factory=list)  # human-readable, for the log


def reconcile(known: list[Entry], present: list[Device], now: str) -> Result:
    """The map after one scan. `known` is not modified."""
    by_key = {d.key: d for d in present}
    entries = [Entry(**{**e.__dict__}) for e in sorted(known, key=lambda e: e.index)]
    changes: list[str] = []

    absent: list[Entry] = []
    for e in entries:
        d = by_key.pop(e.key, None)
        if d is not None:
            if e.misses:
                changes.append(f"camera {e.index} is back")
            e.misses, e.missing_since, e.dshow, e.msmf, e.name = 0, None, d.dshow, d.msmf, d.name
        else:
            absent.append(e)

    new = list(by_key.values())  # still in enumeration order
    if not entries:  # first run: number them in DirectShow order
        for i, d in enumerate(new[: MAX_INDEX + 1]):
            entries.append(Entry(index=i, key=d.key, name=d.name, dshow=d.dshow, msmf=d.msmf))
        if new:
            changes.append(f"camera map created: {len(entries)} camera(s)")
        return Result(entries, changes)

    for e, d in zip(absent, new):
        changes.append(f"camera {e.index} moved: {e.key} -> {d.key}")
        e.previous_key, e.key, e.name, e.dshow, e.msmf = e.key, d.key, d.name, d.dshow, d.msmf
        e.moved_at, e.misses, e.missing_since = now, 0, None
    moved = min(len(absent), len(new))

    for e in absent[moved:]:
        e.misses += 1
        e.dshow = e.msmf = None
        if e.misses == 1:
            e.missing_since = now
        if e.misses == MISSING_AFTER:
            changes.append(f"camera {e.index} is missing ({e.key})")

    used = {e.index for e in entries}
    for d in new[moved:]:
        free = next((i for i in range(MAX_INDEX + 1) if i not in used), None)
        if free is None:
            changes.append(f"no free camera number for {d.key}")
            continue
        used.add(free)
        entries.append(Entry(index=free, key=d.key, name=d.name, dshow=d.dshow, msmf=d.msmf))
        changes.append(f"camera {free} added: {d.key}")

    entries.sort(key=lambda e: e.index)
    return Result(entries, changes)


# ── camera_map.json ─────────────────────────────────────────────────────────────────────────────────────────────────────────

def load(path: Optional[str]) -> list[Entry]:
    if not path or not os.path.exists(path):
        return []
    try:
        with open(path, encoding="utf-8") as fh:
            data = json.load(fh)
        return [
            Entry(index=int(c["index"]), key=str(c["key"]), name=str(c.get("name") or "USB camera"),
                  moved_at=c.get("movedAt"), previous_key=c.get("previousKey"))
            for c in data.get("cameras", [])
            if isinstance(c, dict) and "index" in c and c.get("key")
        ]
    except (OSError, ValueError, TypeError, KeyError) as e:
        # A broken map is renamed, never silently overwritten: it is the only record of which port was which camera.
        logger.error("camera map %s unreadable (%s): keeping it as .bad and starting a new one", path, e)
        try:
            os.replace(path, path + ".bad")
        except OSError:
            pass
        return []


def save(path: Optional[str], entries: list[Entry]) -> None:
    if not path:
        return
    data = {
        "version": 1,
        "cameras": [
            {"index": e.index, "key": e.key, "name": e.name, "movedAt": e.moved_at, "previousKey": e.previous_key}
            for e in sorted(entries, key=lambda e: e.index)
        ],
    }
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2)
    os.replace(tmp, path)
