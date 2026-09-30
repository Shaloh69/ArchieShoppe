# UniThrift Kiosk — ESP32 Firmware

Drives the kiosk's six locker slots: relay control (unlock/lock), door-sensor state, and a
WebSocket link to the API server at `/ws/esp?deviceId=Kiosk-1` (`Analyzation.md` §15).

Board: ESP32 30-pin WROOM (NodeMCU-32S / DevKit v1). Framework: Arduino, via PlatformIO.

## Project layout

```
esp32/unithrift_kiosk/
├── platformio.ini      ← board, framework, build flags, library deps
├── src/main.cpp         ← the ONLY entry point PlatformIO builds
└── include/
    ├── config.h          ← WiFi/server config, GPIO pin map, tunables
    ├── led_status.h       ← status LED patterns
    ├── relay_control.h    ← slot unlock/lock
    ├── door_sensor.h       ← door-open/close detection + debounce
    └── ws_client.h          ← WebSocket connect/send/receive
```

**2026-09-23 cleanup:** this folder used to also carry a top-level `unithrift_kiosk.ino`
plus root-level copies of `config.h`, `door_sensor.h`, `relay_control.h`, `ws_client.h` —
an earlier, less complete draft (wrong relay pins, no door debounce, a TLS connect that
skips `setInsecure()` and would likely fail on real hardware) that PlatformIO was never
actually building (its default `include_dir` is `include/`, confirmed by `main.cpp`'s own
`#include` lines resolving there, not against the project root; `platformio.ini` has no
`src_dir`/`include_dir` override). Removed as dead weight — the files under `include/`
were always the real, maintained ones. If you're reading old notes that reference the
`.ino` or the root-level headers, they're stale; `src/main.cpp` + `include/*.h` is current.

## Build (verify without hardware)

```bash
pio run
```

Confirmed working 2026-09-23 after the cleanup above: full compile, links, and produces a
flashable `.pio/build/kiosk/firmware.bin`.

**Flash usage is at 90%** (1,179,412 / 1,310,720 bytes) — worth knowing before adding
anything, e.g. Phase 4's device registry or the `PERSONAL_CODE_ENTERED` keypad path
`main.cpp`'s own header comment already marks as future work. `-DCORE_DEBUG_LEVEL=0` in
`platformio.ini` already trims debug logging to help; raising it back for troubleshooting
will eat into this further.

## Flash (needs the board plugged in — do this on whichever machine has the USB cable)

The ESP32 is physically connected to the kiosk PC (`desktop-plnv8vd`), not the dev machine.

```bash
pio run --target upload
```

PlatformIO auto-detects the USB serial port; pass `--upload-port COMx` if it picks the
wrong one on a machine with other serial devices attached. `upload_speed = 460800` in
`platformio.ini` — drop it (e.g. to `115200`) if the upload fails to sync.

### Reflashing the real kiosk from the dev machine (over SSH)

Set up 2026-09-24: the kiosk PC has PlatformIO 6.2.0, a copy of this folder at
`C:\kiosk-setup\unithrift_kiosk`, and the board on **COM3** (its CP2102 driver had to be
installed first — without it the board is invisible as a COM port, error 28).

```bash
scp -r esp32/unithrift_kiosk/* "unithrift-kiosk:C:/kiosk-setup/unithrift_kiosk/"   # push your edits
ssh unithrift-kiosk "cd C:\kiosk-setup\unithrift_kiosk && python -m platformio run --target upload --upload-port COM3"
```

Give that `ssh` a generous or no client timeout (a first build takes ~8 minutes; later ones are
much shorter) and run it with your tool's background option rather than a short `timeout` — a
Windows SSH session does not kill a running build when the client disconnects, so a timed-out
client leaves the build running and you can start a second one on top of it. Success looks like
`Hash of data verified.` then `[SUCCESS]`. To watch boot output, read COM3 with pyserial
(`serial.Serial('COM3', 115200)`); pulsing RTS resets the board.

## First boot / WiFi provisioning

No WiFi credentials are baked into the firmware. On first boot (or after a credential
reset) the ESP32 opens its own access point:

1. Connect a phone or laptop to WiFi network **`UniThrift-Kiosk-Setup`**, password
   `kiosk1234`.
2. A captive-portal page should open automatically (or browse to `192.168.4.1`).
3. Enter the kiosk's real WiFi credentials. The ESP32 saves them to flash (NVS) and
   reboots, then connects normally and opens the WebSocket to the API server.

**To reset saved WiFi credentials:** hold the BOOT button (GPIO 0) while powering the
board on, for more than 3 seconds.

**Notes from the first real provisioning attempt (2026-09-24):** the ESP32 is 2.4 GHz only.
The portal's SSID is WPA2-secured — confirmed with a *forced* radio scan; Windows' cached
`netsh wlan show networks` list can show stale entries (it showed an open `ESP_5AF121` for this
board's BSSID that was not real), so force a `WlanScan` before believing an SSID list. And
`WS_HOST` in `config.h` still names the retired Render deployment, so provisioning WiFi alone
will not bring the kiosk online until Phase 6 chooses the new server address.

## Monitor (see live serial output — logging, WS connect status, door events)

```bash
pio device monitor
```

`monitor_speed = 115200` (set in `platformio.ini`).

## Known hardware constraint already handled in firmware

GPIO 36 (VP) and GPIO 39 (VN) — wired to door sensors S-05 and S-06 — are **input-only
pins with no internal pull-up resistor** on the ESP32. `INPUT_PULLUP` is silently ignored
on these two pins; without an external ~10 kΩ pull-up resistor to 3.3 V on each line, the
pin floats and produces false `OPEN` events. Until those resistors are added to the PCB,
`platformio.ini` sets `-DDOOR_SKIP_FLOATING`, which makes `include/door_sensor.h` skip
reading S-05/S-06 entirely rather than report noise. Remove that build flag only after the
pull-ups are physically wired.
