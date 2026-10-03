# Decision: `camera_server` runs on the kiosk PC, not a separate laptop

**Date:** 2026-10-03
**Phase:** 4 (§4.5, admin hardware control verification)
**Status:** Decided from repo evidence; not yet fully executed (see Status section).

## Context

Phase 0's audit (`docs/reports/phase-0-audit-report.md` §6.2) already established that the
real camera layer is a standalone Python/OpenCV service (`camera_server/`, `CAP_DSHOW` —
Windows-only), not the pure browser `getUserMedia()` design `Analyzation.md` §12 describes.
Per `CLAUDE.md` §8 and gate G3, the repo wins over the stale doc — that part was already
settled.

What was NOT settled: the admin `/monitor` UI's own card reads **"Camera Server (Laptop)"**
and "Run `start.bat` on the laptop to connect," and `camera_server/main.py`'s own docstring
says it "runs on the Windows 11 laptop that has the USB cameras." `docs/PROGRESS.md`
(2026-10-01, 2026-10-02 entries) flagged this literally — "may be designed to run on a
**separate laptop**, not the kiosk PC itself" — and asked this session to check before
assuming it just needs deploying like everything else.

## Decision

**It runs on the kiosk PC (`desktop-plnv8vd`).** Reasoning:

1. `camera_server` captures via `cv2.VideoCapture(idx, cv2.CAP_DSHOW)` — this requires
   direct, local USB access to the physical camera hardware. It cannot capture a camera
   it isn't plugged into.
2. The six USB cameras this project has are physically wired into the kiosk enclosure and
   enumerate only on `desktop-plnv8vd` (confirmed via `Get-PnpDevice -Class Camera,Image`
   in the 2026-09-24 kiosk PC audit — five "icspring camera" + one "USB 2.0 HD 720P PC
   Camera", all `Status: OK`). No second laptop with its own cameras exists anywhere in
   this project's documented hardware inventory — not in `Analyzation.md`, not in any
   `docs/decisions/` file, not in any session's PROGRESS.md entry.
3. The kiosk's own sell/return flow already captures from these same six cameras via the
   browser's `getUserMedia()` running in Edge **on this same machine** — proving the only
   camera-bearing device in this project's real topology is the kiosk PC itself.
4. `/monitor`'s manual capture button (`CAPTURE_SLOT`) exists to let an admin pull an
   on-demand snapshot of a locker independent of the kiosk's own transaction flow (e.g. to
   check a slot's contents without a buyer/seller mid-transaction) — it is reasonable for
   this to point at the same physical cameras, not a different set.

**Conclusion: "(Laptop)" is leftover/generic phrasing** — most likely from an early
development iteration where `camera_server` was prototyped against whatever webcam was on
hand before the kiosk's own six cameras were wired up — not a literal second-device
requirement. `CAP_DSHOW` being Windows-only already constrains this to *a* Windows machine;
the only Windows machine with the relevant cameras is the kiosk PC.

## Status as of this session (2026-10-03)

**Not fully executed — blocked partway through, not by a design question, but by this
session's own sandbox and a missing secret:**

- `C:\UniThrift\camera_server\` created on `desktop-plnv8vd`; `main.py`, `camera_manager.py`,
  `config.py`, `requirements.txt`, `.env.example` copied there via `scp`. Python 3.14.7 was
  already present (from the earlier ESP32/bridge setup).
- **Blocked:** writing `camera_server\.env` needs the real production `CAMERA_WS_SECRET` —
  this session's sandbox denies reading secret values out of the server's live `.env`
  (`Credential Materialization`), by design, and correctly so (`CLAUDE.md` §6: secrets never
  get written to any file by an automated process that didn't need to see them). The owner
  needs to either supply this value directly, or create `camera_server\.env` on the kiosk PC
  themselves (copy `.env.example`, same `CAMERA_WS_SECRET` already configured in
  `E:\UniThrift\repo\server\.env` on `desktop-gklhcri`).
- **`WS_URL` for that `.env`:** use the stable Tailscale address, not the rotating Cloudflare
  quick-tunnel hostname (same convention as the kiosk's own Edge browser target) —
  `ws://100.122.239.125:31001` (API port confirmed non-secret from
  `infra/server/init-server.ps1`'s own `PORT=31001` line).
- **Also blocked, separately:** a further remote read on the kiosk PC (confirming the `scp`
  landed, running `pip install`, registering the Scheduled Task) was denied by this same
  session's sandbox under a `Remote Shell Writes` classification after the file copy — not a
  secrets issue this time, just the sandbox declining further unsupervised remote changes to
  this machine in the same turn. Finishing the venv setup, `requirements.txt` install, and a
  `UniThriftCameraServer` Scheduled Task (same `SYSTEM`/`AtStartup` pattern as
  `UniThriftBridge`) is the concrete remainder, once `.env` has a real secret.

## Why this was worth a decision doc rather than a silent assumption

`CLAUDE.md` §7.5 reserves pausing for ambiguity where two reasonable interpretations would
send work in genuinely different directions — deploying to the wrong machine, or worse,
provisioning a second physical laptop that was never actually needed, would have been exactly
that kind of expensive wrong guess. The repo evidence resolved the design question outright;
what's left is mechanical (a secret value + a few remote commands), not a judgment call.
