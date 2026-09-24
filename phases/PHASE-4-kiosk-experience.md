# PHASE 4 — Kiosk Experience Redesign, Ads, and the Second Kiosk PC

**Goal:** turn `/kiosk/*` into a genuinely public-device-grade touch UI (not a shrunk
web app), add an idle/attract ad loop, and prepare for a **second, dedicated Kiosk PC**
that will join Tailscale independently of the current server PC.

## 4.1 Kiosk UI discipline (read before building any kiosk screen)
Public touchscreens fail differently than web apps. Apply these rules everywhere under
`/kiosk/*`, and treat any violation as a bug, not a style nitpick:
- [ ] Minimum tap target 64×64px, generous spacing between adjacent targets (mis-taps on
      a shared public device are costly — wrong locker, wrong action)
- [ ] One primary decision per screen — no dense multi-choice grids like the web app's
      browse page
- [ ] No hover-dependent affordances (there is no hover on a touchscreen) — every
      interactive state must be visible at rest
- [ ] Idle timeout: define and implement a real idle timer (recommend 45–60s of no touch
      during an active session) that gracefully returns to the attract loop with a clear
      "session ended, starting over" message — never leave a half-completed transaction
      state exposed to the next person in line
- [ ] Auto text-size scale-up per Phase 1 §1.2 kiosk multiplier — verify at actual arm's
      length viewing distance, not desk-monitor distance

## 4.2 Idle / attract-loop ad screen (`/kiosk/idle`)
This is the one screen with no direct template — build to this spec:
- [ ] Looping sequence (recommend 15–20s per slide, 4–6 slides): (1) "How UniThrift
      works" 3-step explainer, (2) rotating recently-listed items (real data from
      `GET /api/items`, not placeholder), (3) campus-safety value prop ("skip the risky
      meet-up — verified lockers only"), (4) a QR code linking to the web app for
      off-kiosk browsing
- [ ] Uses the Phase 1 `<AnimatedBackground />` at slightly higher opacity than the web
      app (kiosk is meant to catch a passing glance) but still capped for CPU/battery
      cost since this runs continuously
- [ ] A single, unmistakable "Tap to start" affordance always visible, pulsing gently
      (not seizure-inducing — respect general flashing-content safety even without a
      formal accessibility mandate here)
- [ ] Content for the ad rotation should eventually be admin-configurable (a simple
      `kiosk_ad_slides` table/admin page) rather than hardcoded — flag this as a small,
      explicitly-scoped API addition per `CLAUDE.md` §2 (propose it here, build it here,
      don't silently extend other services' contracts)

## 4.3 Camera capture UI polish
- [ ] Live camera preview with a clear framing guide overlay (helps CV pipeline quality —
      ties directly to the "Quality Gate" blur/brightness check in `Analyzation.md` §10)
- [ ] Real-time feedback if a captured frame fails the quality gate (blurry/dark) —
      currently this likely only surfaces after the round-trip to the Python service;
      consider a lightweight client-side blur/brightness heuristic for instant feedback
      before submitting (propose as scoped enhancement, don't silently change the
      verification pipeline itself)

## 4.4 Second Kiosk PC — planning now, execution paired with Phase 6
- [ ] Document camera enumeration as **per-device config**, not the current hardcoded
      `SLOT_CAMERA_MAP` constant (`Analyzation.md` §12) — two physical machines will not
      enumerate USB cameras in the same order. Store the mapping keyed by a device
      identifier (hostname or a generated kiosk-device-id), settable from an admin page.
- [ ] Confirm the current `Kiosk-1` hardcoded ESP32 `deviceId` (`Analyzation.md` §15
      known limitation) gets a real fix here: a device registry so a second kiosk with
      its own ESP32 board doesn't collide on device identity — small, explicitly-scoped
      backend addition, same rule as 4.2.
- [x] **Remote access to the kiosk PC** — `desktop-plnv8vd` / `100.127.67.64`, Windows 10
      Pro (build 19045), local account **`my computer`** (with a space — `albertarche11` is
      only the Tailscale login). **Done 2026-09-24, verified:** `ssh unithrift-kiosk whoami`
      → `desktop-plnv8vd\my computer`, exit 0, public-key auth with the dedicated
      `~/.ssh/id_ed25519_kiosk` (owner instruction 2026-09-23: a key for this host only).
      SSH sessions carry the **full admin token** (`IsInRole(Administrator)` measured True) —
      no UAC filtering over the OpenSSH exec channel.

      How it got there, kept because these failure modes recur: the key had to be in
      `C:\ProgramData\ssh\administrators_authorized_keys` (an Administrators member's own
      `~\.ssh\authorized_keys` is ignored) and written from a genuinely **elevated**
      PowerShell. The first install script ran non-elevated, `Add-Content` was denied, and it
      printed "added" anyway (PowerShell continues past non-terminating errors) — a false
      success from a script of mine. Replaced by one tested script,
      [`infra/scripts/kiosk-install-ssh-key.ps1`](../infra/scripts/kiosk-install-ssh-key.ps1)
      (checks elevation, writes both key files, reads back before printing CONFIRMED, prints
      the `sshd_config` lines that pick the key file). The owner ran it; it reported
      `CONFIRMED` twice and `DONE`, and the login above then succeeded.

      Known caveats: (1) the node showed `offline, last seen 2m ago` earlier on 2026-09-24
      (ping and port 22 timing out) and was back later the same day — cause unverified; a
      sleep/hibernate setting is a candidate (`powercfg /a`) and matters before this box is
      expected to be always-on. (2) **`winget` is unusable over SSH** — every source
      operation fails `0x80070520` ("a specified logon session does not exist"; MSIX/AppX
      deployment needs an interactive logon session). Use direct `.exe` installers instead.
      (3) A Windows OpenSSH exec channel does **not** kill its children when the client
      disconnects — a build kept running after my client timed out; check `Get-Process`
      before retrying. (4) The join happened BEFORE this phase's software exists, so ACL
      scoping (Phase 6 §6.1) must be done when it lands.
- [!] **Install PlatformIO on the kiosk PC and flash the ESP32** — owner instruction
      2026-09-23 (the ESP32 is USB-plugged into `desktop-plnv8vd`, not the dev machine).
      **Installed and flashed 2026-09-24, both verified on the machine. What remains needs a
      person: WiFi provisioning, and a Phase 6 decision on the server target.**

      Done and measured on the kiosk PC:
      - The board was plugged in but its **CP2102 USB-UART chip (`VID_10C4&PID_EA60`) had no
        driver** (Windows error 28) — so it was invisible as a COM port, not unplugged.
        Installed Silicon Labs' official CP210x driver with `pnputil`; device `Status: OK`,
        board is **COM3** (COM1 is the motherboard's built-in port). Chip ESP32-D0WD-V3
        rev 3.1, MAC `b0:3f:d3:5a:f1:20`. Six cameras also enumerate `OK` (5× "icspring
        camera" + 1× "USB 2.0 HD 720P PC Camera").
      - Installed Git 2.55.0, Python 3.14.7, PlatformIO Core 6.2.0 (direct installers).
      - Copied only `esp32/unithrift_kiosk/` to `C:\kiosk-setup\unithrift_kiosk` — no reason
        to put server/admin source on a public-facing PC. `pio run` built a 1,052,640-byte
        `firmware.bin` (the dev-machine build was 1,179,412 B; cause of the difference not
        investigated — resolved toolchain/library versions is a guess, unverified).
      - `pio run --target upload --upload-port COM3` → `Wrote 1052640 bytes … Hash of data
        verified.` → `[SUCCESS]`. Serial on COM3 shows `[boot] UniThrift Kiosk starting...`
        and the WiFiManager portal. A **forced radio scan** from the kiosk PC sees
        **`UniThrift-Kiosk-Setup`, WPA2-Personal**, BSSID `b0:3f:d3:5a:f1:21` — the right
        name, and secured. (A cached `netsh wlan show networks` listed a stale *open*
        `ESP_5AF121` for the same BSSID, which I first misread as a real open portal; `netsh`
        shows a cache and never rescans — force `WlanScan` before believing an SSID list.)
      - Earlier the same day, no kiosk access needed: removed a stale duplicate draft
        (`unithrift_kiosk.ino` + root-level headers) that PlatformIO never built and that had
        real regressions (wrong relay pins, no door debounce, TLS connect missing
        `setInsecure()`); wrote `esp32/unithrift_kiosk/README.md`. Flash usage is at 90% —
        little headroom for the device registry / keypad work this phase plans.

      Still open:
      1. **WiFi provisioning — needs the owner.** From a phone, join `UniThrift-Kiosk-Setup`
         (password `kiosk1234`), open `192.168.4.1`, enter the kiosk's real **2.4 GHz** WiFi
         (the kiosk PC is on `GFiber_2.4_Coverage_e3280`; an ESP32 cannot use 5 GHz). It cannot
         be done from the PC over SSH: that PC's only link is a USB WiFi adapter (Ethernet is
         disconnected), so joining the ESP32's AP would drop the PC and the SSH session — and
         the WiFi password is the owner's to supply, not mine to lift from the PC's saved
         profiles.
      2. **The firmware's server target is stale.** `include/config.h` hardcodes
         `WS_HOST "unithrift-api.onrender.com"` (:443, TLS) — the Render deployment that was
         deliberately torn down. Once provisioned the board will join WiFi and then fail to
         reach any server. Left unchanged: the new target is a Phase 6 decision (Cloudflare
         quick-tunnel hostnames rotate on restart, and the ESP32 cannot join the tailnet),
         to be made together with the already-filed unauthenticated `/ws/esp`. Reflash from
         here with `ssh unithrift-kiosk` + `python -m platformio run --target upload
         --upload-port COM3` in `C:\kiosk-setup\unithrift_kiosk` (run it with a generous or
         no client timeout — a first build takes ~8 minutes).
- [ ] The new Kiosk PC's Tailscale join is executed in Phase 6 (infra), but the
      **software** it needs (this redesigned kiosk build, device-aware camera config,
      device registry) must be ready before that join happens — sequence it that way,
      don't join hardware to the network before the software it'll run is ready.

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] `/kiosk/idle` attract loop built, ad content real, admin-configurable
- [ ] Idle timeout implemented and tested (walk away mid-transaction, confirm graceful
      reset, no leaked prior-user state)
- [ ] Camera mapping is per-device config, not a hardcoded constant
- [ ] Device registry exists for ESP32 `deviceId` (no more hardcoded `Kiosk-1`)
- [ ] All kiosk screens pass the tap-target/one-decision-per-screen checklist in 4.1
