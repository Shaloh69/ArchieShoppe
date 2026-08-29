# PHASE 7 — Final Full-System Audit & Sign-off

**Goal:** re-run everything Phase 0 checked, against the new design and new
infrastructure, and produce a single final report proving the redesign + migration
didn't silently break anything.

## 7.1 Re-run the API/server audit
- [ ] Re-run the full Phase 0 API audit suite against the new self-hosted URLs — every
      endpoint, same checks (status codes, auth, validation, rate limiting, webhook
      signature verification)
- [ ] Re-run the WebSocket protocol tests against the tunneled connection specifically —
      confirm the ESP32 reconnect-backoff behavior still works correctly through
      Cloudflare Tunnel + Tailscale (this is the one path most likely to have new latency
      characteristics vs. the old Render setup — verify heartbeat timing at 25s interval
      from `Analyzation.md` §11 still lands comfortably inside whatever timeout exists)
- [ ] Re-run the auto-hold-release cron integration test end to end on the new server

## 7.2 Full regression pass
- [ ] Run the complete Phase 5 Playwright visual QA suite — every route, clean pass
- [ ] Run the kiosk functional tests (idle timeout, unlock-sequence sync, camera capture
      countdown sync) against the actual kiosk hardware if available, not just a browser
      simulation — motion-sync-to-real-hardware bugs don't show up in a headless browser
- [ ] Manual smoke test of the full real-world flow at least once end-to-end: seller
      lists item → rents locker → drops item at kiosk → item verified → buyer buys →
      pickup code → buyer unlocks at kiosk → hold auto-releases → seller payout credited

## 7.3 Security pass
- [ ] Confirm no secrets committed anywhere in the repo history touched by this project
      (`git log -p | grep` for common secret patterns, or use a tool like `gitleaks`)
- [ ] Confirm Cloudflare SSL/TLS mode, firewall closure, and Tailscale ACL scoping from
      Phase 6 are all still in place (config drift check)
- [ ] Confirm rate limiting and webhook signature verification still function under the
      new hosting (retest specifically, don't assume it "just carried over")

## 7.4 Performance pass
- [ ] Lighthouse run on `/`, `/app/browse`, `/admin` from an external network location —
      compare against Phase 3's numbers; self-hosting on a residential/campus connection
      may change latency characteristics meaningfully, know the real numbers rather than
      assuming Render-era performance still holds
- [ ] Confirm the animated background (Phase 1) and kiosk attract-loop (Phase 4) hold
      their CPU budget on the actual kiosk PC hardware, not just a dev laptop

## 7.5 Documentation sign-off
- [ ] `docs/reports/phase-7-final-report.md` — one document consolidating: what changed
      overall, what the new architecture looks like (updated version of
      `Analyzation.md` §2's diagram, reflecting the new self-hosted topology), what's
      still a known limitation (carry forward anything from `Analyzation.md` §15 that's
      still true, remove anything this project actually fixed, add anything new)
- [ ] Confirm `Analyzation.md` itself gets updated (not just a new report file) so it
      remains the accurate single source of truth for the system going forward — an audit
      that only lives in a phase report and never updates the canonical doc will rot fast

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] Every checkbox above checked
- [ ] `docs/reports/phase-7-final-report.md` committed
- [ ] `Analyzation.md` updated to reflect current reality
- [ ] Full end-to-end real-world smoke test passed, witnessed manually at least once
