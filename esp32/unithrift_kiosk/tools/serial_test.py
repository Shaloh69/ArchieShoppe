"""
UniThrift ESP32 — direct serial test tool.

Talks to the board's own serial_link.h protocol DIRECTLY, bypassing the kiosk bridge and
the API entirely — for bench-testing relays/solenoids with the ESP32 plugged straight into
a dev laptop, not the kiosk PC. Protocol framing: esp32/unithrift_kiosk/include/serial_link.h
(`UT<{json}` inbound to the board, 115200 baud, newline-terminated).

Usage
-----
    pip install pyserial
    python serial_test.py                        # auto-detect the port, interactive menu
    python serial_test.py --port COM3             # skip auto-detect
    python serial_test.py --port COM3 unlock S-01 # one-shot, no menu
    python serial_test.py --port COM3 lock S-01
    python serial_test.py --port COM3 reboot

Also prints every line the board sends back (HEARTBEAT, DOOR_STATE, the plain-text
`[cmd] ...` log lines, etc.) so you can see the board actually received and acted on a
command, not just that the script ran.
"""

import argparse
import json
import sys
import time
from typing import Optional

try:
    import serial
    from serial.tools import list_ports
except ImportError:
    print("Missing dependency. Run:  pip install pyserial")
    sys.exit(1)

BAUD = 115200
TX_PREFIX = "UT<"  # PC -> board (mirrors serial_link.h's LINK_RX, which is the board's view)
SLOTS = ["S-01", "S-02", "S-03", "S-04", "S-05", "S-06"]


def detect_port():
    """Same heuristic as infra/kiosk/unithrift_bridge.py: the ESP32's USB-UART chip is a
    Silicon Labs CP210x (VID 0x10C4)."""
    candidates = [p for p in list_ports.comports() if p.vid == 0x10C4 or "CP210" in (p.description or "")]
    if len(candidates) == 1:
        return candidates[0].device
    if len(candidates) > 1:
        print("Multiple CP210x devices found, pick one:")
        for p in candidates:
            print(f"  {p.device}  ({p.description})")
        sys.exit(1)
    print("No CP210x (ESP32) device found. Pass --port explicitly, e.g. --port COM3")
    print("All ports seen:")
    for p in list_ports.comports():
        print(f"  {p.device}  ({p.description})")
    sys.exit(1)


def send(ser: "serial.Serial", msg: dict):
    line = TX_PREFIX + json.dumps(msg) + "\n"
    ser.write(line.encode("utf-8"))
    print(f">> {line.strip()}")


def drain_for(ser: "serial.Serial", seconds: float):
    """Print whatever the board sends back for a bit — HEARTBEAT, DOOR_STATE, [cmd] logs."""
    deadline = time.time() + seconds
    while time.time() < deadline:
        line = ser.readline().decode("utf-8", errors="replace").rstrip()
        if line:
            print(f"<< {line}")


def do_command(ser: "serial.Serial", action: str, slot: Optional[str]):
    if action == "unlock":
        send(ser, {"type": "UNLOCK_SLOT", "slotId": slot})
    elif action == "lock":
        send(ser, {"type": "LOCK_SLOT", "slotId": slot})
    elif action == "reboot":
        send(ser, {"type": "REBOOT"})
    else:
        raise ValueError(f"unknown action: {action}")
    drain_for(ser, 2.0)


def interactive(ser: "serial.Serial"):
    print("\nConnected. Board output streams below as it arrives.")
    print("Commands: unlock <slot>, lock <slot>, reboot, quit   (slots: S-01..S-06)\n")
    while True:
        drain_for(ser, 0.2)  # flush anything pending (e.g. boot banner, heartbeats) before the prompt
        try:
            raw = input("> ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if not raw:
            continue
        parts = raw.split()
        action = parts[0].lower()
        if action in ("quit", "exit", "q"):
            return
        if action == "reboot":
            do_command(ser, "reboot", None)
            continue
        if action in ("unlock", "lock") and len(parts) == 2:
            slot = parts[1].upper()
            if slot not in SLOTS:
                print(f"'{slot}' isn't one of {SLOTS}")
                continue
            do_command(ser, action, slot)
            continue
        print("Didn't understand that. Try: unlock S-01 / lock S-01 / reboot / quit")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", help="e.g. COM3. Auto-detected if omitted.")
    parser.add_argument("action", nargs="?", choices=["unlock", "lock", "reboot"], help="one-shot mode")
    parser.add_argument("slot", nargs="?", help="e.g. S-01 (required for unlock/lock)")
    args = parser.parse_args()

    port = args.port or detect_port()
    print(f"Opening {port} @ {BAUD} baud...")
    ser = serial.Serial(port, BAUD, timeout=0.3)
    time.sleep(2)  # the board resets on DTR toggle when the port opens; let it finish booting
    drain_for(ser, 1.5)  # show the boot banner so a hang here is visible, not silent

    try:
        if args.action:
            if args.action in ("unlock", "lock") and not args.slot:
                parser.error(f"'{args.action}' needs a slot, e.g. {args.action} S-01")
            do_command(ser, args.action, args.slot.upper() if args.slot else None)
        else:
            interactive(ser)
    finally:
        ser.close()


if __name__ == "__main__":
    main()
