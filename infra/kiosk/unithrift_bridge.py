"""
UniThrift kiosk bridge - USB serial <-> API /ws/esp.

Runs on the kiosk PC. Owns the USB serial port to the ESP32 and holds the WebSocket to the
API on the board's behalf, relaying messages in both directions UNCHANGED.

Why this exists
---------------
The ESP32 is permanently plugged into the kiosk PC, so it does not need a radio, a server
address or a TLS stack of its own (and EcoCharge's kiosk measured the radio's power draw
crashing a board on the kiosk USB hub). The PC is physically inside the kiosk and already has
connectivity, so it owns both concerns: the board owns none of them, and rotating the server
address or the device secret never means reflashing it.

The server's WebSocket contract did not change: this is a dumb pipe. Every line the board
prints as `UT>{json}` goes to /ws/esp as the same JSON text frame the board used to send
itself, and every frame the API sends comes back down as `UT<{json}`. The only messages the
bridge invents are link-layer ones that never reach the server:

    PC -> board   {"type":"LINK_STATE","server":true|false}   every LINK_STATE_EVERY_S
    PC -> board   {"type":"LINK_STATUS_REQUEST"}              on every (re)connect, and to
                                                              probe a port for the board

Protocol framing lives in esp32/unithrift_kiosk/include/serial_link.h.

Configuration (environment, so nothing secret is in a Scheduled Task's action string, which
any local user can read with `schtasks /Query /V`):
    UNITHRIFT_WS_BASE     ws://<host>:<port>   e.g. ws://100.122.239.125:31001 (Tailscale IP;
                          the board's traffic never goes through the public tunnel)
    UNITHRIFT_ESP_SECRET  the API's ESP_WS_SECRET, sent as `Authorization: Bearer <secret>`
    UNITHRIFT_BRIDGE_LOG / UNITHRIFT_BRIDGE_HEARTBEAT   file paths (defaults below)

Usage
-----
    python unithrift_bridge.py                          # port auto-detected
    python unithrift_bridge.py --port COM3
    python unithrift_bridge.py --dry-run                # read the board and print; never connect
    python unithrift_bridge.py --detect-only            # print the board's port, then exit
    python unithrift_bridge.py --port socket://127.0.0.1:9999 --ws-base ws://localhost:3001
                                                        # a pretend board over TCP (tests)
"""

import argparse
import json
import logging
import logging.handlers
import os
import socket
import sys
import threading
import time
from collections import deque
from datetime import datetime

try:
    import serial  # pyserial
    from serial.tools import list_ports
except ImportError:
    print("pyserial is required:  python -m pip install pyserial", file=sys.stderr)
    sys.exit(1)

try:
    import websocket  # websocket-client
except ImportError:
    print("websocket-client is required:  python -m pip install websocket-client",
          file=sys.stderr)
    sys.exit(1)


TX_PREFIX = "UT>"   # board -> PC
RX_PREFIX = "UT<"   # PC -> board

# How long a probe waits for the board to answer LINK_STATUS_REQUEST before trying the next port.
PROBE_SECONDS = 4.0
# Silence this long on an open port means we are on the wrong device, or the board has stopped
# (it heartbeats every ~15 s), so re-detect rather than sit there quietly.
SILENCE_SECONDS = 60.0
# How often the board is told whether the API is reachable (drives its status LED).
LINK_STATE_EVERY_S = 5.0
# WebSocket keepalive: detect a half-open connection well before the OS would.
WS_PING_INTERVAL_S = 20
WS_PING_TIMEOUT_S = 10
# Reconnect backoff, seconds. Reset once a connection has stayed up for STABLE_AFTER_S.
BACKOFF_MIN_S, BACKOFF_MAX_S, STABLE_AFTER_S = 2.0, 30.0, 30.0

# Events worth replaying after an outage: they are audit history. Anything else (heartbeats,
# status, and above all PERSONAL_CODE_ENTERED, which expects an immediate answer) is stale the
# moment the link drops, so it is discarded instead.
REPLAYABLE_TYPES = {"DOOR_STATE", "LOCKER_ERROR"}
REPLAY_MAX_EVENTS = 200
REPLAY_MAX_AGE_S = 300

# Single-instance guard. Two bridges fight over one COM port and the device's single
# espConnections slot on the server. Enumerating processes lies when the bridge runs as SYSTEM.
#
# On Windows this is a named mutex: the OS releases it the moment the process dies, so it can
# never go stale, and nothing else on the machine can take it. It used to be a bound socket on
# 127.0.0.1:49678, which sits in Windows' dynamic port range (49152-65535): when any other program
# happened to get 49678 as its temporary port, every bridge start refused with "another bridge is
# already running" and the lockers stopped answering (found 2026-11-07 on the dev machine, where
# the bridge end-to-end tests failed exactly that way). Global\ covers every session (the SYSTEM
# task and a logged-in user); a process without the right to create global objects falls back to
# its own session's namespace. The socket remains the check on other systems.
SINGLE_INSTANCE_PORT = 49678
SINGLE_INSTANCE_MUTEX = "UniThriftKioskBridge"
_instance_lock = None


def _claim_windows_mutex():
    import ctypes
    from ctypes import wintypes

    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel32.CreateMutexW.argtypes = [wintypes.LPVOID, wintypes.BOOL, wintypes.LPCWSTR]
    kernel32.CreateMutexW.restype = wintypes.HANDLE
    error_already_exists, error_access_denied = 183, 5
    for scope in ("Global\\", "Local\\"):
        handle = kernel32.CreateMutexW(None, False, scope + SINGLE_INSTANCE_MUTEX)
        err = ctypes.get_last_error()
        if handle and err == error_already_exists:
            kernel32.CloseHandle(handle)
            return False
        if handle:
            return handle  # held for the life of the process; Windows closes it on exit
        if err == error_access_denied and scope == "Global\\":
            # Either a bridge running as SYSTEM holds it (we may not open it), or this process may not create global objects.
            # Opening by name tells them apart: "not found" means nobody holds it, so try this session's namespace instead.
            kernel32.OpenMutexW.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.LPCWSTR]
            kernel32.OpenMutexW.restype = wintypes.HANDLE
            synchronize, error_file_not_found = 0x00100000, 2
            other = kernel32.OpenMutexW(synchronize, False, scope + SINGLE_INSTANCE_MUTEX)
            open_err = ctypes.get_last_error()
            if other:
                kernel32.CloseHandle(other)
                return False
            if open_err != error_file_not_found:
                return False
        # Could not create the object in this namespace: try the next one.
    return None


def claim_single_instance():
    global _instance_lock
    if sys.platform == "win32":
        held = _claim_windows_mutex()
        if held is False:
            return False
        if held:
            _instance_lock = held
            return True
        # Neither namespace was usable: fall through to the socket check rather than run unguarded.
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        # No SO_REUSEADDR on purpose: the point is to FAIL when the port is taken.
        sock.bind(("127.0.0.1", SINGLE_INSTANCE_PORT))
        sock.listen(1)
    except OSError:
        sock.close()
        return False
    _instance_lock = sock  # held for the life of the process
    return True


LOG_PATH = os.environ.get("UNITHRIFT_BRIDGE_LOG", r"C:\UniThrift\logs\bridge.log")
HEARTBEAT_PATH = os.environ.get("UNITHRIFT_BRIDGE_HEARTBEAT",
                                r"C:\UniThrift\logs\bridge-heartbeat.txt")

_logger = logging.getLogger("unithrift-bridge")


def setup_logging():
    """Console plus a rotating file. Scheduled Tasks discard stdout, so a bridge that only
    printed would be silent in production."""
    _logger.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s [%(levelname)s] %(message)s", "%Y-%m-%d %H:%M:%S")
    sh = logging.StreamHandler(sys.stdout)
    sh.setFormatter(fmt)
    _logger.addHandler(sh)
    try:
        os.makedirs(os.path.dirname(LOG_PATH), exist_ok=True)
        fh = logging.handlers.RotatingFileHandler(LOG_PATH, maxBytes=1_000_000, backupCount=5,
                                                  encoding="utf-8")
        fh.setFormatter(fmt)
        _logger.addHandler(fh)
    except Exception as e:  # logging must never be the thing that stops the bridge
        _logger.warning("cannot write log file %s: %s", LOG_PATH, e)


def log(level, msg):
    getattr(_logger, level.lower() if level.lower() != "warn" else "warning")(msg)


def parse_board_line(line):
    """Return the decoded object for a `UT>{json}` line, or None for anything else (log noise,
    a line cut short by a reset, an unrelated device). Tolerates junk before the prefix."""
    at = line.find(TX_PREFIX)
    if at < 0:
        return None
    try:
        obj = json.loads(line[at + len(TX_PREFIX):])
    except json.JSONDecodeError:
        return None
    return obj if isinstance(obj, dict) and isinstance(obj.get("type"), str) else None


def is_link_layer(obj):
    """Link-layer frames (LINK_STATE, LINK_STATUS_REQUEST, ...) travel only between the bridge
    and the board. They must never be forwarded to the server, which would log them as unknown
    message types - and, worse, would let a board-side bug inject arbitrary frame types."""
    return obj["type"].startswith("LINK_")


def encode_for_board(obj):
    """One compact JSON object per line. Compact separators and ensure_ascii keep it free of
    raw newlines, which would split it into two frames and corrupt both."""
    return (RX_PREFIX + json.dumps(obj, separators=(",", ":"), ensure_ascii=True) + "\n").encode("ascii")


class Bridge:
    def __init__(self, port, ws_base, secret, device_id="Kiosk-1", baud=115200, dry_run=False):
        self.port_name = port
        self.ws_base = (ws_base or "").rstrip("/")
        self.secret = secret
        self.device_id = device_id
        self.baud = baud
        self.dry_run = dry_run

        self.ser = None
        self._ser_lock = threading.Lock()   # serial writes come from several threads
        self.stop = threading.Event()
        self.ws = None
        self.ws_up = False
        self.last_rx = time.time()          # last valid UT> line from the board
        self.last_status_report = None
        self.replay = deque(maxlen=REPLAY_MAX_EVENTS)   # (monotonic time, json text)
        self.counts = {"board_lines": 0, "to_server": 0, "from_server": 0,
                       "dropped": 0, "replayed": 0, "errors": 0}
        try:
            os.makedirs(os.path.dirname(HEARTBEAT_PATH), exist_ok=True)
        except Exception:
            pass

    # -- liveness ----------------------------------------------------------------------
    def _touch_heartbeat(self):
        """Stamp a file every time a board line is genuinely decoded. A process that merely
        exists proves nothing (a hung bridge still shows as Running); a file whose mtime only
        advances when a line is parsed proves work is happening. The watchdog reads this."""
        try:
            with open(HEARTBEAT_PATH, "w") as f:
                f.write(datetime.now().isoformat())
        except Exception:
            pass

    # -- serial ------------------------------------------------------------------------
    def _open(self, name):
        """Open `name` without resetting the board. On these dev boards DTR/RTS drive EN/IO0
        and pyserial asserts both on open, which reboots the ESP32 - so the port is built
        unopened, the lines are cleared, and only then opened."""
        s = serial.serial_for_url(name, do_not_open=True)
        s.baudrate = self.baud
        s.timeout = 0.5
        try:
            s.dtr = False
            s.rts = False
        except Exception:
            pass  # socket:// test ports have no modem lines
        s.open()
        return s

    def detect_port(self):
        """Find the board by asking it. Windows re-enumerates USB serial adapters (COM numbers
        move after a reboot or a replug), so pinning a COM number is a bug waiting to happen;
        instead, ask every plausible port for a STATUS_REPORT and take the one that answers."""
        candidates = []
        try:
            for p in list_ports.comports():
                is_cp210 = p.vid == 0x10C4 or "CP210" in (p.description or "")
                candidates.append((0 if is_cp210 else 1, p.device))
        except Exception as e:
            log("WARN", f"cannot list serial ports: {e}")
            return None
        candidates.sort()
        log("INFO", "detecting the board on: " + (", ".join(d for _, d in candidates) or "(no ports)"))

        for _, dev in candidates:
            if self.stop.is_set():
                return None
            try:
                probe = self._open(dev)
            except Exception as e:
                log("INFO", f"  {dev}: cannot open ({e})")
                continue
            try:
                probe.write(encode_for_board({"type": "LINK_STATUS_REQUEST"}))
                deadline, buf = time.time() + PROBE_SECONDS, ""
                while time.time() < deadline:
                    buf += probe.read(256).decode("utf-8", errors="replace")
                    while "\n" in buf:
                        line, buf = buf.split("\n", 1)
                        obj = parse_board_line(line)
                        if obj and obj["type"] in ("STATUS_REPORT", "HEARTBEAT"):
                            log("INFO", f"  {dev}: UniThrift board found")
                            return dev
                log("INFO", f"  {dev}: no UniThrift answer")
            finally:
                try:
                    probe.close()
                except Exception:
                    pass
        return None

    def open_serial(self):
        """Open the board's port, retrying forever: an unplugged or mid-reflash board is a
        normal condition, not a reason to exit."""
        while not self.stop.is_set():
            if not self.port_name or self.port_name.lower() == "auto":
                found = self.detect_port()
                if not found:
                    log("WARN", "board not found on any port - retrying in 5s")
                    self.stop.wait(5)
                    continue
                self.port_name = found
            try:
                self.ser = self._open(self.port_name)
                log("INFO", f"serial open on {self.port_name} @ {self.baud} (DTR/RTS held low - board not reset)")
                self.last_rx = time.time()
                return True
            except Exception as e:
                log("WARN", f"cannot open {self.port_name}: {e} - retrying in 5s")
                self.stop.wait(5)
        return False

    def send_to_board(self, obj):
        with self._ser_lock:
            if not self.ser:
                return False
            try:
                self.ser.write(encode_for_board(obj))
                return True
            except Exception as e:
                log("ERROR", f"serial write failed: {e}")
                self.counts["errors"] += 1
                return False

    # -- server side -------------------------------------------------------------------
    def _forward_to_server(self, text, obj):
        """Send one board message to the API, or park/drop it if the link is down."""
        if self.ws_up and self.ws is not None:
            try:
                self.ws.send(text)
                self.counts["to_server"] += 1
                return
            except Exception as e:
                log("WARN", f"send to server failed: {e}")
        if obj["type"] in REPLAYABLE_TYPES:
            self.replay.append((time.monotonic(), text))
        else:
            self.counts["dropped"] += 1

    def _flush_replay(self):
        """After a reconnect, deliver parked events in order, skipping any that are too old to
        still be meaningful."""
        now = time.monotonic()
        while self.replay and self.ws_up:
            at, text = self.replay.popleft()
            if now - at > REPLAY_MAX_AGE_S:
                self.counts["dropped"] += 1
                continue
            try:
                self.ws.send(text)
                self.counts["replayed"] += 1
            except Exception:
                self.replay.appendleft((at, text))
                return

    def _on_open(self, ws):
        self.ws_up = True
        log("INFO", "connected to the API")
        self.send_to_board({"type": "LINK_STATE", "server": True})
        # The server just (re)registered us and knows nothing about the doors, so ask the
        # board for a fresh STATUS_REPORT rather than trusting an old one.
        self.send_to_board({"type": "LINK_STATUS_REQUEST"})
        self._flush_replay()

    def _on_message(self, ws, message):
        try:
            obj = json.loads(message)
        except (TypeError, ValueError):
            log("WARN", "non-JSON frame from the API - ignored")
            return
        if not isinstance(obj, dict) or not isinstance(obj.get("type"), str):
            return
        self.counts["from_server"] += 1
        if obj["type"] not in ("HEARTBEAT_ACK",):
            log("INFO", f"-> board {obj}")
        self.send_to_board(obj)

    def _on_close(self, ws, code, reason):
        if self.ws_up:
            log("WARN", f"API connection closed (code={code} reason={reason})")
        self.ws_up = False
        self.send_to_board({"type": "LINK_STATE", "server": False})

    def _on_error(self, ws, error):
        # Fires on every failed reconnect attempt too; the loop below logs the backoff.
        log("WARN", f"API connection error: {error}")

    def ws_loop(self):
        url = f"{self.ws_base}/ws/esp?deviceId={self.device_id}"
        headers = [f"Authorization: Bearer {self.secret}"]
        backoff = BACKOFF_MIN_S
        while not self.stop.is_set():
            started = time.monotonic()
            self.ws = websocket.WebSocketApp(url, header=headers, on_open=self._on_open,
                                             on_message=self._on_message,
                                             on_close=self._on_close, on_error=self._on_error)
            # Never log `url` with headers - the secret is in the headers, not the URL.
            log("INFO", f"connecting to {url}")
            try:
                self.ws.run_forever(ping_interval=WS_PING_INTERVAL_S, ping_timeout=WS_PING_TIMEOUT_S)
            except Exception as e:
                log("WARN", f"websocket run failed: {e}")
            self.ws_up = False
            if self.stop.is_set():
                break
            backoff = BACKOFF_MIN_S if time.monotonic() - started >= STABLE_AFTER_S else min(backoff * 2, BACKOFF_MAX_S)
            log("INFO", f"reconnecting in {backoff:.0f}s")
            self.stop.wait(backoff)

    # -- board side --------------------------------------------------------------------
    def reader_loop(self):
        buf = ""
        while not self.stop.is_set():
            # Connected but hearing nothing: the wrong device, or the right one stopped.
            # Both are fixed by detecting again.
            if self.ser and time.time() - self.last_rx > SILENCE_SECONDS:
                log("WARN", f"no board line for {SILENCE_SECONDS:.0f}s on {self.port_name} - re-detecting")
                with self._ser_lock:
                    try:
                        self.ser.close()
                    except Exception:
                        pass
                    self.ser = None
                self.port_name = "auto" if self.port_name and not self.port_name.startswith("socket://") else self.port_name
                self.last_rx = time.time()
                continue
            if not self.ser:
                if not self.open_serial():
                    return
            try:
                chunk = self.ser.read(256).decode("utf-8", errors="replace")
            except Exception as e:
                log("WARN", f"serial read failed: {e} - reopening")
                with self._ser_lock:
                    try:
                        self.ser.close()
                    except Exception:
                        pass
                    self.ser = None
                self.stop.wait(1)
                continue
            if not chunk:
                continue
            buf += chunk
            if len(buf) > 8192:          # a line that never ends is noise; keep only its tail
                buf = buf[-1024:]
            while "\n" in buf:
                line, buf = buf.split("\n", 1)
                obj = parse_board_line(line.strip())
                if obj is None:
                    continue             # ordinary log output
                self.last_rx = time.time()
                self.counts["board_lines"] += 1
                self._touch_heartbeat()
                if is_link_layer(obj):
                    continue             # link-layer: never forwarded
                if obj["type"] == "STATUS_REPORT":
                    self.last_status_report = obj
                text = line[line.find(TX_PREFIX) + len(TX_PREFIX):].strip()
                if self.dry_run:
                    log("INFO", f"<- board {obj}")
                else:
                    self._forward_to_server(text, obj)

    def link_state_loop(self):
        while not self.stop.is_set():
            self.send_to_board({"type": "LINK_STATE", "server": bool(self.ws_up)})
            self.stop.wait(LINK_STATE_EVERY_S)

    def stats_loop(self):
        # A line even when nothing is wrong: silence is indistinguishable from a dead process.
        while not self.stop.is_set():
            self.stop.wait(60)
            if self.stop.is_set():
                break
            c = self.counts
            log("INFO", f"STATS board_lines={c['board_lines']} to_server={c['to_server']} "
                        f"from_server={c['from_server']} dropped={c['dropped']} "
                        f"replayed={c['replayed']} errors={c['errors']} "
                        f"serial={'up' if self.ser else 'down'} api={'up' if self.ws_up else 'down'}")

    def run(self):
        log("INFO", f"bridge starting - port={self.port_name} api={self.ws_base or '(none)'} "
                    f"device={self.device_id} dry_run={self.dry_run}")
        if not self.open_serial():
            return 1
        targets = [self.reader_loop, self.stats_loop]
        if not self.dry_run:
            targets += [self.ws_loop, self.link_state_loop]
        for t in targets:
            threading.Thread(target=t, daemon=True).start()
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            log("INFO", "interrupted")
            self.stop.set()
            if self.ws is not None:
                try:
                    self.ws.close()
                except Exception:
                    pass
        return 0


def main():
    ap = argparse.ArgumentParser(description="UniThrift kiosk serial<->API bridge")
    ap.add_argument("--port", default="auto",
                    help="serial port (COM3), 'auto' (default), or socket://host:port for a pretend board")
    ap.add_argument("--ws-base", default=None, help="API WebSocket base (default: $UNITHRIFT_WS_BASE)")
    ap.add_argument("--device-id", default="Kiosk-1")
    ap.add_argument("--baud", type=int, default=115200)
    ap.add_argument("--dry-run", action="store_true", help="read and print, never connect to the API")
    ap.add_argument("--detect-only", action="store_true", help="print the board's port, then exit")
    args = ap.parse_args()
    setup_logging()

    if args.detect_only:
        found = Bridge(args.port, "", "", baud=args.baud, dry_run=True).detect_port()
        if not found:
            log("ERROR", "board not found on any port")
            sys.exit(1)
        print(found)
        sys.exit(0)

    if not claim_single_instance():
        log("ERROR", "another bridge is already running - exiting (two bridges fight over the "
                     "COM port and the server's single connection slot for this device)")
        sys.exit(0)  # not a failure: the other instance is doing the job

    ws_base = (args.ws_base or os.environ.get("UNITHRIFT_WS_BASE", "")).strip()
    secret = os.environ.get("UNITHRIFT_ESP_SECRET", "").strip()
    if not args.dry_run:
        if not ws_base:
            log("ERROR", "no API address: pass --ws-base or set UNITHRIFT_WS_BASE")
            sys.exit(2)
        if not secret:
            log("ERROR", "UNITHRIFT_ESP_SECRET is not set - the API will refuse every connection")
            sys.exit(2)

    sys.exit(Bridge(args.port, ws_base, secret, device_id=args.device_id, baud=args.baud,
                    dry_run=args.dry_run).run())


if __name__ == "__main__":
    main()
