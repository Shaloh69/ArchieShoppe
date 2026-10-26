# PHASE 5C — Money by admin action only, and the admin money page (owner-directed)

**History, kept short so the reversal is visible.** 2026-10-22: the owner asked for PayMongo
"the way we do in EngiRent" (shared gateway on Render, live only, build now); steps G0-G5 were
built and tested (commit `640ca2a`). 2026-10-26, before anything went live, the owner reversed
it: *"reset the server remove paymongo completely. Revise the admin to show current money on
hand etc current ballance returnee money money people owe etc etc. this will now be purely
admin approval and send money."* The file name and branch name predate the reversal and are
kept rather than rewriting history.

Full reasoning: `docs/decisions/manual-money-only.md` (supersedes
`docs/decisions/paymongo-shared-gateway.md`). Runs before §5B.7, as the owner directed.

## Steps

- [x] **M1 — PayMongo removed completely.** Gateway client, poller and confirm path, the
      webhook route and its raw-body mount, both QR Ph routes (now 404), `PAYMENT_MODE` and every
      PayMongo/gateway env setting, the shop's QR Ph section, PayMongo checkout tab and the
      misleading `?topup=success` "Balance has been credited" handler, and the shop client's QR
      Ph calls. `tsc --noEmit` clean on the server, shop and admin; a grep finds no functional
      `PAYMENT_MODE`/`PAYMONGO_`/QR Ph/gateway reference left (historical comments only).
      `paymongo_payments` keeps its name (no schema change).
- [x] **M2 — `GET /api/reports/money`** (admin-only, read-only, additive): cash on hand,
      owed to users, cashouts to send, escrow, refunds returned/pending, expected-in top-ups,
      earned (commission + slot fees), a books check and recent cash movements. Received,
      sent and the wallet total checked against direct SQL on the dev DB: exact match.
- [x] **M3 — Admin `/money` page**, template first: `design/templates/admin-money.png` (a
      first capture came back blank and was redone, not kept) and
      `design/templates/components/money-summary-ref-dribbble-cash-flow.png`. "Money" sits
      second in the sidebar with its own wallet icon. Every card links to the queue where the
      admin acts. Visual baselines `admin-money.png` + `admin-money-books-off.png` from a fixed
      response (live totals churn on every API test run). Two non-existent token classes
      (`status-warning-50/700/800`) caught by measuring the token list before they shipped
      invisible.
- [x] **M4 — Tests.** `manual-topup.spec.ts` pins QR Ph and the old webhook (with the exact
      2026-09-19 forgery) as 404; the endpoint matrix covers `/reports/money`. Full API audit at
      4 workers: 248 passed, 8 failed while the freshly started dev MySQL refused connections
      under load ("Can't reach database server"); every one of those specs re-run alone: all
      pass. Visual: admin 20/20 after a deliberate rebaseline (the new sidebar row shifts every
      admin page; diffs read by eye first); shop and kiosk unchanged except the documented
      drift pair (shop item-detail, kiosk `/buy` flow). Two leaked pending top-ups from
      throwaway accounts rejected through the admin API, one of them left by this phase's own
      deleted gateway spec.
- [x] **M5 — On the live server (`desktop-gklhcri`), 2026-10-26.** Server `.env` backed up
      (`E:\UniThrift\secrets\server-env-backup-20261026-212259.env`) and its one dead line,
      `PAYMENT_MODE`, removed (no `PAYMONGO_*` lines were ever there; no BOM, verified).
      Deployed `23908b3 → c5510be` with `deploy.ps1`, tasks by name only. The first deploy
      stopped at the shop build: `next build` had never been run since §5B.6, and FrozenRoute
      broke every production prerender (fixed in `c5510be`, see `docs/PROGRESS.md`). API, shop,
      admin, kiosk restarted; the two tunnel tasks were left running on purpose (no code in them,
      and a restart rotates both public URLs). The pending Phase 4 migration
      (`kiosk_device_registry`, additive) applied on API start. `/api/reports/money` on the live
      DB matched direct SQL exactly (no approved top-ups or cashouts yet, wallets ₱0, 3 top-ups
      ₱2,500 awaiting approval, books balanced); admin `/money` serves 200.

## Definition of done

- [x] M1-M4 done and verified as written above
- [x] M5: deployed to the server and `/money` checked there against the live data
- [~] `docs/PROGRESS.md` updated (done); merge into `redesign/integration` deliberately
      deferred: this branch is stacked on the unfinished Phase 5B and Phase 6 branches, so
      merging it now would carry their unchecked work into integration. It merges together
      with 5B once §5B.7 is done.
