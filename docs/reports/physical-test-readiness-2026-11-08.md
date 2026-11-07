# Physical test readiness, 2026-11-08

Owner asked: "check if the whole system is ready for a complete physical testing rundown, from user to user, refunds, etc."

## Verdict

**Ready to run the full physical rundown**, with one fix waiting to be installed on the kiosk PC (the bridge lock, below).
Everything a person does end to end is covered by passing tests against the real API and database, and every live
service the physical test needs was found running.

## What was checked, and the result

### Automated, against the real local API and database

| Suite | Result |
|---|---|
| API audit (money, refunds, payouts, races, codes, auth, WebSocket, bridge) | 278 tests: 272 passed first run; the 6 bridge tests failed because of the lock bug below, and pass 6/6 after the fix |
| End-to-end flows (shop, admin, kiosk: buy at the kiosk, sell drop-off, return, refunds, idle timeout, transitions) | 30 tests: 27 passed; 3 were out of date with the rebuilt pages and pass after updating them |
| Works specs (every gated page and component, shop/admin/kiosk) | 433 tests: 421 passed; the 12 others were out of date with the rebuilt pages or the 2026-11-04 one-template rule, timing collisions from a server restart mid-run, or the owed kiosk transitions spec; all pass now |

The user-to-user paths these prove: top-up approved by an admin -> seller lists (now refused with named fields when the
text is too short) -> admin activates -> seller code opens the locker -> buyer pays from the wallet (balance falls by
exactly the price, order HELD) -> pickup code opens the locker -> refund requested within the window (full tier, the
API's amount) -> refund in the admin queue -> settlement and seller payout (API audit: refund-settlement, sale-payout).

### Live system (desktop-gklhcri + the kiosk PC)

| Part | Found |
|---|---|
| API, shop, admin, kiosk, both tunnels | Running (scheduled tasks), API health ok in production mode |
| Database | Migrated (notifications applied 2026-11-07), daily backup task, a fresh backup taken before the last migration |
| ESP32 locker board (Kiosk-1) | Connected through the USB serial bridge on COM5, heartbeat every 15 s, up 2.5 h, no recent errors (last P2024 was 2026-10-26) |
| Cameras | Camera server connected to the API, 6 cameras detected |
| Vision service (ResNet50, SIFT, SSIM, OCR) | Healthy in Docker on port 31004, deep learning and OCR enabled |
| Kiosk screen | Fits the 768x1024 portrait panel, centred, full width, no scroll |

## Found and fixed in this check

1. **Listing "Validation error"** (shop sell form): the form only checked that the title and description were not empty,
   the API needs at least 3 and 10 characters, so a short description failed with a bare "Validation error". The form now
   checks the same limits and names any field the API refuses. Live since a8c0b74.
2. **Kiosk bridge could refuse to start** (`infra/kiosk/unithrift_bridge.py`): its single-instance lock was a socket on
   port 49678, inside Windows' range of temporary ports. Whenever any other program happened to get 49678, every bridge
   start logged "another bridge is already running" and exited, and the lockers would stop answering. It is now a
   Windows named mutex. Committed df3e968, tested (a second copy is refused, the lock frees on exit, bridge e2e 6/6).
   **NOT YET INSTALLED on the kiosk PC**: the install was blocked by the session's permission rules (it writes and
   restarts a service on that machine). The kiosk's copy is byte-identical to the previous repo version, so the install
   is a straight file swap plus a restart of the UniThriftBridge task (a backup and automatic rollback are scripted).
3. **Misleading "Python AI server not reachable"** at every API start: the warm-up check did not send the service's API
   key, got 401 and logged a failure while the service was healthy. It now sends the key (ef1cadb).
4. **Stale tests** updated to the rebuilt pages (refund page wording, browse heading, login field, the kiosk's shared
   tokens since 2026-11-04, the nested screen transition on the harness page).

## Known limits to keep in mind during the physical test

- The kiosk screens for sell/slot, sell/place and return still use the older design (they work; the end-to-end sell and
  return flows pass). Rebuilding them is the next design work.
- There is no door sensor confirmation: the door pins float, so "open" means "the unlock reached the board for 5 s".
- The public tunnel addresses change whenever a tunnel restarts; read them with `infra/server/public-urls.ps1`.
- The kiosk PC has no graphics driver (Microsoft Basic Display Adapter), so the panel may not be at its native resolution.
- Listing photos (at least 3) and the optional video are planned, not built (docs/decisions/listing-photos-video.md).

## Suggested physical rundown order

1. Buyer and seller accounts on the live shop; buyer tops up by GCash, admin approves in /top-ups.
2. Seller lists an item (try a too-short description first: it must say which field), rents a locker, admin activates.
3. At the kiosk: seller code, Open locker, place the item (camera photographs it).
4. Buyer buys on the shop or at the kiosk, gets the pickup code; at the kiosk: code, Open locker, take the item.
5. Buyer requests a refund within 12 hours; at the kiosk: return with the same code; admin compares photos and decides.
6. Admin: /money books check, seller payout and cashout.
