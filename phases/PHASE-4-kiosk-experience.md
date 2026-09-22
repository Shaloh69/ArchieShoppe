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
- [!] **Remote access to the kiosk PC** — `desktop-plnv8vd` / `100.127.67.64`, owned by
      `albertarche11@gmail.com`. Joined the tailnet and reachable (5 ms direct). **OpenSSH
      Server is now confirmed running, 2026-09-22** — measured, not assumed: `tailscale
      ping` succeeds direct (63ms, not relay), raw TCP to port 22 is open, and a real SSH
      handshake completes (host key exchanged, added to `known_hosts`) before failing on
      `Permission denied (publickey,password,keyboard-interactive)`. That is the server
      correctly rejecting an unauthorized key, not a network or firewall problem — a clean
      distinction from the 2026-09-13 state, where nothing on port 22 answered at all.
      **What's left, blocked on the owner:** a dedicated key needs to be added to that
      account's `authorized_keys` on the kiosk PC itself, an interactive action
      (`CLAUDE.md` §7.1). Owner instruction 2026-09-23: create one specifically for this
      host rather than reusing the `desktop-gklhcri` key. Generated
      `~/.ssh/id_ed25519_kiosk` (ed25519, no passphrase, matching the automated-access
      pattern the `desktop-gklhcri` key already uses) and a matching `~/.ssh/config`
      entry (`Host unithrift-kiosk 100.127.67.64`) so future connections use it
      automatically. Its **public** key (safe to share, the private half never leaves
      the dev machine):

      ```
      ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIH04eB29+cf4rXZZKN27ZrUYxEEWXf3yRGFgzPTBufDZ shaloh@MinnieDumpor-unithrift-kiosk
      ```

      We still do not know whether `albertarche11` is the real local Windows username or
      just the Tailscale login identity — SSH's own "Permission denied" response never
      reveals which, by design. The owner-facing PowerShell block (run as Administrator
      on the kiosk PC) handles both the admin-group and standard-account case and prints
      `whoami` as its first line either way:

      ```powershell
      $key = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIH04eB29+cf4rXZZKN27ZrUYxEEWXf3yRGFgzPTBufDZ shaloh@MinnieDumpor-unithrift-kiosk"
      whoami
      if ((whoami /groups) -match "BUILTIN\\Administrators") {
          Add-Content -Path C:\ProgramData\ssh\administrators_authorized_keys -Value $key
          icacls C:\ProgramData\ssh\administrators_authorized_keys /inheritance:r /grant "Administrators:F" /grant "SYSTEM:F" | Out-Null
          "added to administrators_authorized_keys"
      } else {
          New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.ssh" | Out-Null
          Add-Content -Path "$env:USERPROFILE\.ssh\authorized_keys" -Value $key
          "added to $env:USERPROFILE\.ssh\authorized_keys"
      }
      ```

      **Owner reported running this 2026-09-24; re-tested and still rejected** —
      identical `Permission denied (publickey,password,keyboard-interactive)`, same as
      before the script ran. **Diagnosed for real 2026-09-24 from a screenshot of the
      actual PowerShell transcript**, not guessed: two things, both now known.

      1. **The real local Windows account is named `My Computer`** (with a space) —
         `whoami` printed `desktop-plnv8vd\my computer`. `albertarche11` was always
         only the Tailscale login identity, never the local account.
      2. **The write genuinely failed, and the script's own success line was wrong.**
         `whoami /groups` correctly matched `BUILTIN\Administrators` (the account IS an
         admin), so the script took the `administrators_authorized_keys` branch — but
         that PowerShell window was not itself running elevated, and Windows denied the
         write to `C:\ProgramData\ssh\`: `Add-Content : Access to the path
         '...administrators_authorized_keys' is denied.` PowerShell's default
         non-terminating-error behaviour let the script carry on past that and print
         `"added to administrators_authorized_keys"` regardless — a false success
         message from a script *I* wrote, the exact failure mode this project's own
         rules exist to catch. Group membership is not the same as an elevated process
         token; the fix is opening PowerShell itself as Administrator (right-click →
         Run as Administrator), not just being logged in as an admin-capable account.

      Corrected script — verifies by reading the file back rather than trusting the
      write call, and fails loudly instead of printing a hopeful string regardless:

      ```powershell
      $key = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIH04eB29+cf4rXZZKN27ZrUYxEEWXf3yRGFgzPTBufDZ shaloh@MinnieDumpor-unithrift-kiosk"
      whoami
      try {
          Add-Content -Path C:\ProgramData\ssh\administrators_authorized_keys -Value $key -ErrorAction Stop
          icacls C:\ProgramData\ssh\administrators_authorized_keys /inheritance:r /grant "Administrators:F" /grant "SYSTEM:F" | Out-Null
          if ((Get-Content C:\ProgramData\ssh\administrators_authorized_keys) -match [regex]::Escape($key)) {
              "CONFIRMED: key is in the file"
          } else {
              "WARNING: write reported no error but the key was not found on read-back"
          }
      } catch {
          "FAILED: $($_.Exception.Message)"
          "This almost always means PowerShell itself isn't running elevated -- close this window, reopen PowerShell via right-click on its icon -> Run as Administrator, then run this block again."
      }
      ```

      Still needs the owner to run this (as Administrator) and report exactly what it
      prints — the earlier "added to ..." message is now known to be untrustworthy on
      its own.
      Note the join happened BEFORE this phase's software exists — the opposite of the
      sequencing the item below asks for — so ACL scoping must be done when it lands.
- [!] **Install PlatformIO on the kiosk PC and flash the ESP32** — owner instruction
      2026-09-23, the ESP32 is physically plugged into `desktop-plnv8vd` via USB (the
      kiosk PC, not the dev machine). **Blocked on the same SSH item directly above** —
      flashing needs the board physically present, so this can only happen on that
      machine, either by the owner directly or by me once SSH access works.

      **Everything that didn't need kiosk access, done today:** the firmware project
      (`esp32/unithrift_kiosk/`) carried a stale, incomplete earlier draft alongside the
      real one — a top-level `unithrift_kiosk.ino` plus root-level copies of `config.h`,
      `door_sensor.h`, `relay_control.h`, `ws_client.h`, none of them on PlatformIO's
      actual build path (confirmed: no `src_dir`/`include_dir` override in
      `platformio.ini`, and `main.cpp`'s own `#include` lines resolve against
      `include/`, not the project root) and missing real fixes present in the
      maintained copies — wrong relay GPIO pins, no door-sensor debounce, and a TLS
      WebSocket connect missing `setInsecure()` (the ESP32 has no CA root store, so
      that version would likely fail to connect at all). Removed the stale copies;
      `src/main.cpp` + `include/*.h` was always the real firmware. Then actually
      compiled it with PlatformIO on the dev machine (already installed there from
      earlier project work) — `pio run` → `[SUCCESS]`, a real linked `firmware.elf` and
      flashable `.bin`. **Flash usage is at 90%** (1,179,412 / 1,310,720 bytes) — little
      headroom left for the device registry or keypad work this phase already plans;
      worth reconsidering `CORE_DEBUG_LEVEL` and library choices before adding much
      more. Wrote `esp32/unithrift_kiosk/README.md` covering the build/flash/monitor
      commands, first-boot WiFi provisioning (AP `UniThrift-Kiosk-Setup`), and the
      GPIO 36/39 floating-pin constraint already handled by `-DDOOR_SKIP_FLOATING`.

      What's left needs the physical board: `pio run --target upload` on
      `desktop-plnv8vd` itself, then completing WiFi provisioning on the real kiosk
      network (README has the full sequence). Same blocker as the item above.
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
