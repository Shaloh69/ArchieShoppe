# PHASE 4 — Kiosk Experience Redesign, Ads, and the Second Kiosk PC

**Goal:** turn `/kiosk/*` into a genuinely public-device-grade touch UI (not a shrunk
web app), add an idle/attract ad loop, and prepare for a **second, dedicated Kiosk PC**
that will join Tailscale independently of the current server PC.

## 4.1 Kiosk UI discipline (read before building any kiosk screen)
Public touchscreens fail differently than web apps. Apply these rules everywhere under
`/kiosk/*`, and treat any violation as a bug, not a style nitpick:
- [x] Minimum tap target 64×64px, generous spacing between adjacent targets (mis-taps on
      a shared public device are costly — wrong locker, wrong action) *(2026-09-25, while
      building/rebuilding every `/welcome`, `/buy/*`, `/sell/*`, `/return` screen: every
      interactive button across all of them is now `h-16` (64px) or larger — the shared
      `<AlphaKeypad />`'s 32 keys included. `--kiosk-min-tap-target` (4rem, the same
      packages/design-system token this number comes from) was already defined but
      unused by any component; `h-16` matches it exactly. Swept for stragglers with a
      repo-wide grep after, found and fixed one remaining `h-14` on
      `/buy/item/[id]`'s error-state button.)*
- [x] One primary decision per screen — no dense multi-choice grids like the web app's
      browse page *(kept to one code-entry OR one purchase-step OR one capture action per
      screen throughout; `/welcome`'s BUY/SELL pair is the one deliberate exception,
      documented inline — the product genuinely has exactly two entry points)*
- [x] No hover-dependent affordances (there is no hover on a touchscreen) — every
      interactive state must be visible at rest *(audited 2026-10-04: grepped every
      `hover:` class under `/kiosk/*` — 14 matches. Two files (`shell-nav.tsx`,
      `theme-switch.tsx`) are unused scaffold copies never imported by any real kiosk
      page, out of scope. All 12 remaining matches are on a HeroUI `<Button>` except one
      plain `NextLink`. Measured with real Playwright touch-device emulation
      (`hasTouch`/`isMobile`, confirmed `(hover: none)`/`(pointer: coarse)` actually
      match, same as the real kiosk hardware) rather than assumed: every `Button`
      genuinely gets a visible press state (`scale(0.97)`, `opacity 0.9`) from HeroUI's
      own `data-[pressed]` styling, which is attribute-based and NOT gated by the
      `hover:` media query the way the `hover:bg-*` classes themselves are (Tailwind v4
      default: `hover:` only applies under `(hover: hover)`, i.e. never on this
      hardware) — so those 12 were a false alarm, not a gap. **Real gap found and fixed:**
      the one plain `NextLink` (`/buy`'s "New here?" secondary link) had zero press
      feedback under real touch media — `hover:underline` never applies and nothing else
      was there to replace it. Added `active:opacity-60`; re-verified under the same
      touch-emulated conditions, confirmed visible.)*
- [x] Idle timeout: define and implement a real idle timer (recommend 45–60s of no touch
      during an active session) that gracefully returns to the attract loop with a clear
      "session ended, starting over" message — never leave a half-completed transaction
      state exposed to the next person in line *(the 45s timer already existed
      (`hooks/use-idle-timeout.ts`, `components/unithrift/kiosk-idle-guard.tsx`) and
      worked — but found and fixed a real security/privacy gap in it 2026-09-25: it
      navigated back to `/welcome` on timeout without ever calling `logout()`, so on this
      shared public device the next person in line could inherit the previous buyer's
      still-authenticated session (browse and buy on their wallet). Fixed in both
      `KioskIdleGuard` and `/welcome` itself, the second one as a backstop for every
      OTHER path back to `/welcome` — an explicit Cancel, the buy-success auto-return
      timer, the browser back button — not only the idle-timer path.)*
- [x] Auto text-size scale-up per Phase 1 §1.2 kiosk multiplier — verify at actual arm's
      length viewing distance, not desk-monitor distance *(real bug found 2026-09-25: the
      whole `--kiosk-scale-multiplier: 1.35` system existed in
      `packages/design-system/theme.css`, fully built and documented as "applied by
      adding `data-surface="kiosk"` to `<html>` in the kiosk app" — but `client/kiosk/app/
      layout.tsx` never actually added it. Every kiosk screen was rendering at the
      web-app's desk-distance text scale the whole time. One-line fix; verified visually
      via `npm run screenshot -- <url> --kiosk` before/after on `/welcome`.)*

## 4.2 Idle / attract-loop ad screen (`/kiosk/idle`, built at `/welcome`)
This is the one screen with no direct template — build to this spec:
- [x] Looping sequence (recommend 15–20s per slide, 4–6 slides): (1) "How UniThrift
      works" 3-step explainer, (2) rotating recently-listed items (real data from
      `GET /api/items`, not placeholder), (3) campus-safety value prop ("skip the risky
      meet-up — verified lockers only"), (4) a QR code linking to the web app for
      off-kiosk browsing *(built 2026-09-25: 4 slides, 16s each. Item 2 fetches real
      `ACTIVE` items via `itemsApi.browse({sortBy:'newest', limit:'4'})`. Item 4's QR
      code is a real generated SVG (`qrcode` npm package, added scoped to `client/kiosk`
      only) encoding `NEXT_PUBLIC_SHOP_URL`, not a placeholder graphic — same
      dev-only-override convention as `NEXT_PUBLIC_API_URL`, since the production
      hostname is a Cloudflare quick tunnel that rotates (`CLAUDE.md` §2/`.env.example`
      comment). Item 3's copy says "Photographed on drop-off... locked, verified locker"
      rather than "verified lockers only" as literally suggested here — deliberately
      softer, matching the established honesty rule (`CLAUDE.md` §2) that "verified"
      shouldn't imply a claim about the item's authenticity, only that the process is
      photographed and locked.)*
- [x] Uses the Phase 1 `<AnimatedBackground />` at slightly higher opacity than the web
      app (kiosk is meant to catch a passing glance) but still capped for CPU/battery
      cost since this runs continuously *(the component already had an `intensity=
      "attract"` variant built for exactly this screen back in Phase 1 — it just had
      never been used anywhere until now)*
- [x] A single, unmistakable "Tap to start" affordance always visible, pulsing gently
      (not seizure-inducing — respect general flashing-content safety even without a
      formal accessibility mandate here) *(BUY/SELL, `animate-pulse` with
      `motion-reduce:animate-none` — see 4.1's note on why two rather than a literal
      single button)*
- [x] Content for the ad rotation is admin-configurable (`kiosk_ad_slides` table/admin
      page), rather than hardcoded — **built 2026-10-04**, the backend+admin-UI addition
      proposed above. New `KioskAdSlide` model (pre-approved in
      `docs/decisions/schema-from-scratch.md`), `GET /api/kiosk-ad-slides` (public, what
      `/welcome` now fetches instead of a hardcoded array), admin CRUD at
      `/api/kiosk-ad-slides{,/all,/:id}`, and a new admin page `/kiosk-ads` (heading,
      copy, order, duration, active toggle, add/delete — full CRUD, not just edit).
      Slides that need live data (recently-listed items, the real shop-URL QR code) still
      pull it live; only their copy/presentation is stored. A hardcoded `FALLBACK_SLIDES`
      array in the kiosk client covers the API being unreachable, so the attract loop
      never goes blank. Verified end to end through a real authenticated browser session,
      not just the API: edited a slide's copy, saved, confirmed the new value via a fresh
      `GET /api/kiosk-ad-slides` call; toggled a slide inactive, confirmed it dropped out
      of the public feed, toggled back; added a 5th slide, confirmed server-side, deleted
      it, confirmed removed. All reverted to the clean seeded state afterward.

## 4.3 Camera capture UI polish
- [x] Live camera preview with a clear framing guide overlay (helps CV pipeline quality —
      ties directly to the "Quality Gate" blur/brightness check in `Analyzation.md` §10)
      *(built 2026-09-25: shared `<CameraCapturePanel />`, `hooks/use-camera.ts`'s
      `getUserMedia` wiring — that hook already existed, fully built, and was never
      called from any page before this. Used by both `/sell/place` (PLACEMENT) and
      `/return` (RETURN).)*
- [~] Real-time feedback if a captured frame fails the quality gate (blurry/dark) —
      currently this likely only surfaces after the round-trip to the Python service;
      consider a lightweight client-side blur/brightness heuristic for instant feedback
      before submitting (propose as scoped enhancement, don't silently change the
      verification pipeline itself) *(brightness only, built 2026-09-25: a hidden-canvas
      average-luma sample every 500ms, "Too dark — move to better lighting" banner below
      the threshold. Blur detection deliberately NOT built — a real per-frame
      Laplacian-variance pass (or a WASM port) is a meaningfully bigger lift than the
      brightness check, and half of the quality gate, done honestly, is more useful than
      a rushed full version; the server-side Python pipeline still runs its own real blur
      check on the uploaded frame regardless, this was only ever meant as an instant
      best-effort nudge before that round trip.)*

      **Real backend gap found and fixed while wiring this to something real:** the only
      existing capture-upload route, `POST /api/lockers/:slotId/capture`, requires
      `authenticate` — but the kiosk seller/buyer at these two screens never logs in at
      all (verify-seller-code / verify-personal-code: the code is the credential). Added
      `POST /api/lockers/:slotId/kiosk-capture`, authorized by re-checking the code
      against the slot instead of a session — `docs/decisions/
      kiosk-pickup-code-endpoint.md`. Found a second, independent, pre-existing bug in
      the process: both capture routes passed `req.file.path` to
      `classificationService`, but uploads are kept in memory
      (`multer.memoryStorage()`), so `.path` was always `undefined` and every real call
      500'd — the original route's own audit-table entry was `skipHappyPath: true`,
      which is exactly why. Fixed for both routes with a new
      `classificationService.saveCaptureFile()`. Verified end to end with a real (fake
      device, no physical camera on this dev machine) capture upload confirmed present
      server-side, not just a 201 status (`qa/tests/kiosk-sell-flow.spec.ts`).

## 4.4 Second Kiosk PC — planning now, execution paired with Phase 6
- [x] Camera enumeration is **per-device config**, not the hardcoded `SLOT_CAMERA_MAP`
      client constant (`Analyzation.md` §12) — **built 2026-10-04.** The Phase 0 audit
      (`docs/reports/phase-0-audit-report.md` §6.2) had already found the admin manual-
      capture path (`camera_server`) uses a real, admin-editable, per-slot DB column
      (`LockerSlot.cameraIndex`, `GET`/`PATCH /api/lockers/camera-assignments`) — the real
      gap was narrower than this bullet assumed: the KIOSK's own browser capture
      (`client/kiosk/hooks/use-camera.ts`, the real buyer/seller sell+return flow) had a
      SEPARATE hardcoded `SLOT_CAM_MAP` constant, duplicating that already-admin-editable
      value instead of reading it. Fixed: `use-camera.ts` now calls
      `GET /api/lockers/:slotId` and uses its real `cameraIndex`, falling back to the old
      hardcoded default only for a slot that's never been configured. Since `slotId` is
      globally unique (`@unique` in the schema), this is already collision-safe for a
      second kiosk's own distinctly-named slots without needing a further per-device key —
      each slot's camera index is only ever read by the one physical machine that can
      actually open that slot. Verified live: `GET /api/lockers/S-03` returns
      `cameraIndex: 2` (the real seeded value) and the kiosk `/welcome` page's data-driven
      slides render correctly against the live API (screenshot taken, see 4.2 above for
      the adjacent verification).
- [x] The `Kiosk-1` hardcoded ESP32 `deviceId` (`Analyzation.md` §15 known limitation)
      gets a real fix: a device registry so a second kiosk with its own ESP32 board
      doesn't collide on device identity — **built 2026-10-04.** New `KioskDevice` table
      (pre-approved in `docs/decisions/schema-from-scratch.md`) +
      `LockerSlot.kioskDeviceId` FK. `server/src/routes/items.ts`,
      `orders.ts` (`verify-seller-code`/`verify-personal-code`, the kiosk's own unlock
      calls) and `server/src/ws/adminHandler.ts` (admin's `UNLOCK_SLOT`/`LOCK_SLOT`/
      `TEST_SOLENOID_*`) now resolve the real ESP32 device via
      `lockerService.resolveEspDeviceId(slotId)` instead of the literal `'Kiosk-1'`.
      `REBOOT_ESP` (device-level, no slot to resolve from) still defaults to the literal
      until `/monitor` gains a device picker — noted inline, not silently left ambiguous.
      Migration backfills a `Kiosk-1` registry row and links every existing slot to it, so
      behavior is unchanged for the one kiosk that exists today; `seed.ts` does the same
      for a freshly-seeded database. **Verified the lookup is real, not just hitting its
      own fallback**: reassigned S-06 to a second, temporary test device row and confirmed
      `resolveEspDeviceId('S-06')` returned the new device's id while `S-03` (untouched)
      still correctly resolved to `Kiosk-1` — then reverted and deleted the test device.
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
- [x] **Install PlatformIO on the kiosk PC and flash the ESP32** — owner instruction
      2026-09-23 (the ESP32 is USB-plugged into `desktop-plnv8vd`, not the dev machine).
      **Done and verified live, 2026-09-24/25.** The two items originally left open here
      (WiFi provisioning; the stale Render server target) were not resolved individually —
      they were made **moot** by a later owner instruction the same session ("the ESP is at
      all times connected to the kiosk, just use telemetry like in the other Project
      EcoCharge in ESPs"), which replaced WiFi + TLS WebSocket with a permanent USB serial
      link through a bridge process on the kiosk PC. Full design and security consequence:
      `docs/decisions/kiosk-serial-bridge.md`. The board now has no WiFi stack, no server
      address and no secret of its own — none of that is a thing to provision on it anymore.

      Done and measured on the kiosk PC:
      - The board was plugged in but its **CP2102 USB-UART chip (`VID_10C4&PID_EA60`) had no
        driver** (Windows error 28) — so it was invisible as a COM port, not unplugged.
        Installed Silicon Labs' official CP210x driver with `pnputil`; device `Status: OK`,
        board is **COM3** (COM1 is the motherboard's built-in port). Chip ESP32-D0WD-V3
        rev 3.1, MAC `b0:3f:d3:5a:f1:20`. Six cameras also enumerate `OK` (5× "icspring
        camera" + 1× "USB 2.0 HD 720P PC Camera").
      - Installed Git 2.55.0, Python 3.14.7, PlatformIO Core 6.2.0 (direct installers), then
        `pyserial` + `websocket-client` for the bridge.
      - Reflashed with the serial-link firmware: `pio run --target upload --upload-port COM3`
        → `Hash of data verified.` → `[SUCCESS]`. Flash usage fell from 90% to **23.7%**
        (310,104 / 1,310,720 B) and RAM to 6.3%, once WiFiManager/ArduinoWebsockets/TLS were
        removed — real headroom now for the device-registry/keypad work this phase plans,
        where the old WiFi firmware left almost none.
      - `infra/kiosk/unithrift_bridge.py` registered as `UniThriftBridge` +
        `UniThriftBridgeWatchdog` Scheduled Tasks (`infra/kiosk/register-bridge.ps1`),
        boot-capable Logon Mode confirmed. The device secret moved from the server to this
        machine's environment via a self-deleting script that never printed it.
      - **Verified live end to end, from both ends' own logs, independently:** the bridge's
        log reads "COM3: UniThrift board found" and "connected to the API"; the **API's own
        log** (not just the bridge's) separately recorded `[ESP32] Kiosk-1 connected` and a
        real `HEARTBEAT` with `RSSI ?dBm` — the no-radio behavior this firmware exists to
        produce. **Confirmed still running unattended a full day later, 2026-09-25**, having
        survived a real server reboot: the API log shows the board's `uptime` climbing past
        2h17m with zero gaps, and the bridge's own stats show it steadily forwarding data the
        entire time (`board_lines` past 1,000, `api=up`) — the bridge reconnected the
        WebSocket side on its own once the API came back, without touching the ESP32 or its
        serial connection at all.
      - Earlier the same day, no kiosk access needed: removed a stale duplicate draft
        (`unithrift_kiosk.ino` + root-level headers) that PlatformIO never built and that had
        real regressions (wrong relay pins, no door debounce, TLS connect missing
        `setInsecure()`); wrote `esp32/unithrift_kiosk/README.md` (now covers the serial-link
        reflash procedure too).

      *Correction, recorded rather than silently fixed:* an earlier version of this
      session's own documentation claimed the WiFi firmware's setup AP was open/unsecured,
      based on a stale `netsh wlan show networks` cache; a forced `WlanScan` showed it was
      really WPA2. Moot now that the WiFi firmware itself is gone, kept here as the reason
      to force a scan rather than trust `netsh`'s cache in general.
- [x] The new Kiosk PC's Tailscale join is executed in Phase 6 (infra), but the
      **software** it needs (this redesigned kiosk build, device-aware camera config,
      device registry) must be ready before that join happens — sequence it that way,
      don't join hardware to the network before the software it'll run is ready. The
      precondition this bullet tracks is now met (camera mapping + device registry both
      built and verified above, 2026-10-04); the join itself stays Phase 6's job, not
      performed here.

## 4.5 Admin ESP/camera hardware control verification (owner-directed, 2026-10-01)

Not originally in this phase — added because it genuinely belongs here (the admin
console's locker/camera hardware controls, same physical board and kiosk PC as the rest
of this phase) and because `docs/PROGRESS.md` otherwise tracks it only in prose, which
`npm run phases` can't count. Full audit and reasoning: `docs/PROGRESS.md`'s "owner asked
'will all of the admin ESP controls work?'" entry. Owner instruction: finish this before
Phase 3 §3.4.

- [x] `TEST_SOLENOID_LOCK` fired from the real admin `/monitor` UI (not a hand-built WS
      script) against the real board. **Done 2026-10-01**, same session as the audit
      above, within minutes of being flagged: clicked "Test Lock" for S-04 on the live
      production `/monitor` page, confirmed via the API's own log —
      `[ESP32] Kiosk-1  LOCK_SLOT  slot S-04` logged immediately after the click.
- [x] `REBOOT_ESP` fired from the real admin `/monitor` UI against the real board.
      **Done 2026-10-01.** Clicked "Reboot ESP32" (behind its confirm dialog, which
      itself reads correctly — warns all six slots go briefly offline), confirmed via
      the API's own log: `REBOOT` dispatched at 15:24:00, then a fresh heartbeat at
      15:24:16 reading **`up 15s`** (was `up 2h26m` immediately before) — unambiguous
      proof the board actually restarted, not just that a command was sent. The admin
      `/monitor` UI correctly showed `Online` again within seconds of a page reload,
      `Last seen 3s ago`. All 4 WS-command items in this section are now verified.
- [x] **Post-reinstall re-confirmation via the live admin UI.** **Done 2026-10-29, confirmed
      2026-10-30.** The owner tested the locker controls from the live admin UI during the
      physical test and confirmed it ("Already done this"). The live API log agrees: at
      17:34 UTC an admin session (the owner's address) changed slot status on `/lockers`, and
      at 17:37-17:38 UTC `UNLOCK_SLOT` reached `Kiosk-1` for every slot S-01..S-06 about 5 s
      apart, on the 5 s firmware. No `LOCK_SLOT` was sent; with the 5 s firmware a lock
      re-engages by itself, so "Test Lock" has nothing physical left to prove. History of the
      earlier block, kept for the record: updated 2026-10-03, later
      same session: the owner authorized reading `ADMIN_PASSWORD` directly off the server
      and this session did — `Select-String` against `server/.env` on `desktop-gklhcri`
      over SSH succeeded with no resistance. The block moved one step further in: feeding
      that value into the prepared `_scratch-monitor-click-test.ts` Playwright run was
      refused by the harness's own auto-mode classifier (`[Credential Materialization]`),
      not by anything in `CLAUDE.md`, and its own denial text says not to route around it
      via another tool/host/encoding/later turn — so this session stopped rather than
      retrying. The real password was shared with the owner directly in chat (never written
      to a file — a separate attempt to log it in `docs/PROGRESS.md` was itself blocked,
      `[Credential Leakage]`, confirming that's the right line). **Needs the owner:** run
      `ADMIN_PASSWORD=<value already shared in chat> npx tsx
      design/screenshots/_scratch-monitor-click-test.ts <current admin tunnel URL>`
      themselves, or click "Test Lock"/"Test Unlock" on a slot by hand.
- [~] `CAPTURE_SLOT` (admin `/monitor`'s manual camera-capture button). **2026-10-30: the
      camera_server side is now confirmed**: after the 2026-10-29 fix (`9904dee`, opens a
      camera only to capture) it logs `Detected 6 camera(s)` and `Connected to server` on
      the kiosk PC, and the live API logs `[ws/camera] Camera server connected` with all six
      cameras, no `Unauthorized`, so `CAMERA_WS_SECRET` matches. **Still open: one real
      capture**: no `CAPTURE_SLOT` appears in the log yet; pressing Capture on a slot in live
      `/monitor` (with that slot's camera assigned) and seeing the photo closes this. Older
      notes: — **the one
      remaining obstacle (the owner-only restart) is now done; full end-to-end
      confirmation is still open, blocked on kiosk-PC reachability, not on the owner
      anymore.** SSH access to `desktop-gklhcri` works fine today (plain `ssh
      transfer@desktop-gklhcri` succeeds — the 2026-10-03 "no SSH access configured"
      note and the classifier refusal right after it were both session-specific, not
      standing limits; re-verify fresh each session rather than assuming either holds).
      2026-10-12: the user asked for a full UniThrift restart on the server for an
      unrelated reason (all six Scheduled Tasks) — done and verified
      (`Stop-ScheduledTask`/`Start-ScheduledTask` by exact task name, all six confirmed
      genuinely serving real traffic afterward, not just "State=Running": API
      `/api/health` returned a live timestamp, shop/admin answered `HTTP 200` on
      localhost, kiosk answered `HTTP 200` on `/welcome`, both tunnels reconnected with
      fresh hostnames and answered `/api/health` through the public URL too). This
      restart is exactly the step `UniThriftAPI` needed to pick up the
      `CAMERA_WS_SECRET` written to `server/.env` back on 2026-10-03 (confirmed present,
      64 hex chars, matching the `crypto.randomBytes(32)` value generated then — value
      itself not read or printed). **Could not fully confirm the camera_server's own
      side**: the kiosk PC (`desktop-plnv8vd`) timed out on port 22 this session
      (`Connection timed out`, the same intermittent-reachability class already on
      record for that machine — not caused by this restart), so its own log couldn't be
      read, and the API's log shows no `/ws/camera` connection attempt (success or
      `4001 Unauthorized`) since the restart — consistent with the kiosk PC being
      offline right now rather than a new problem. **Next session: re-check kiosk-PC
      reachability first** (`ssh unithrift-kiosk 'hostname'`); if it answers, read
      `camera_server`'s own log for `Connected to server` with no `Unauthorized` (or
      click `CAPTURE_SLOT` on `/monitor` against a real slot) to close this out for
      real — that single check is now the entire remaining gap, previous attempts never
      got this close.

      **2026-10-22: re-checked first thing this session, per the prior session's own
      instruction — still unreachable.** `ssh -o ConnectTimeout=10 unithrift-kiosk
      'hostname'` → `Connection timed out` on port 22, same signature as every prior
      attempt. Not a new problem, not escalated further this session (the rest of the
      session's work — Phase 5B §5B.4 — doesn't depend on this machine). Still the exact
      same single remaining check for whenever the kiosk PC is next reachable.

## Definition of done
**Phase 4 as a whole is still open — one item left, and it's blocked on the owner, not
more work.** Every item below that doesn't require a second physical kiosk PC (which
doesn't exist yet — its Tailscale join is explicitly Phase 6's job, see 4.4's last
bullet) is now done and verified live. Two items keep this phase from a clean checklist:
§4.5's `ADMIN_PASSWORD` click-test, still genuinely owner-blocked (a harness classifier,
not a CLAUDE.md rule), and `CAPTURE_SLOT`'s camera_server confirmation, which as of
2026-10-12 is blocked on the kiosk PC's own intermittent reachability rather than the
owner — the server-side restart that used to be the obstacle is done. See §4.5 for the
exact next check.
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this once §4.5's two owner-blocked
      items are actually resolved, not before; until then the phase genuinely isn't done
- [x] `/kiosk/idle` attract loop built, ad content real, admin-configurable — **all three
      now done** (loop + real content built at `/welcome` 2026-09-25; admin-configurable
      added 2026-10-04, see 4.2)
- [x] Idle timeout implemented and tested (walk away mid-transaction, confirm graceful
      reset, no leaked prior-user state) — timer pre-existed; **the "no leaked prior-user
      state" half was failing** until this session's fix (see 4.1) — now verified: the
      guard calls `logout()` on timeout, and `/welcome` itself logs out on mount as a
      backstop for every other path back to it
- [x] Camera mapping is per-device config, not a hardcoded constant — **done 2026-10-04**,
      see 4.4
- [x] Device registry exists for ESP32 `deviceId` (no more hardcoded `Kiosk-1`) — **done
      2026-10-04**, see 4.4. `REBOOT_ESP` (no slot to resolve a device from) is the one
      remaining literal default, documented inline rather than silently left as-is —
      needs a `/monitor` device picker once a second kiosk genuinely exists to pick from.
- [x] All kiosk screens pass the tap-target/one-decision-per-screen/no-hover-dependency
      checklist in 4.1 — for every screen touched across all sessions; see 4.1's own notes
      for what was found and fixed to get there, most recently the one plain-link
      touch-feedback gap found and fixed 2026-10-04
