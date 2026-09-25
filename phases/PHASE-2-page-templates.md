# PHASE 2 — Per-Page Templates & Implementation

**Goal:** every route gets (a) a named reference template, (b) a saved reference
screenshot, (c) a rebuilt page matching that reference's structure but in the Phase 1
design system, (d) a passing Playwright visual check (Phase 5 pipeline, but the *first*
baseline capture happens here, at the end of this page's work).

## 2.0 Process for every single page (repeat this loop per route)
1. Open the route's entry in `TEMPLATE-LINKS.md`. If a route isn't listed, add it there
   first — don't build a page without a named template.
2. Save a reference screenshot of the linked template/example to
   `design/templates/<route-slug>.png` (screenshot the live demo page at the same
   viewport width you'll test against in Phase 5 — desktop 1440px and, for kiosk routes,
   the actual kiosk screen resolution from `esp32`/kiosk PC specs).
3. Rebuild the route's layout using Phase 1 tokens, matching the template's structural
   decisions (grid, hierarchy, spacing rhythm) — not its literal colors/fonts.
4. Wire real data — this phase does NOT touch API contracts (`CLAUDE.md` §2), only
   consumes existing endpoints exactly as documented in `Analyzation.md` §5.
5. Take an implementation screenshot at the same viewport (`npm run screenshot`, the
   Phase 0 §0.0 tool), do a manual side-by-side diff against
   `design/templates/<route-slug>.png` — structural sanity only (not pixel-perfect
   matching — you're not cloning the template, you're reusing its bones).
6. Check the route off below. (Formal automated baselines get established in Phase 5,
   once — Playwright's own `snapshotDir` mechanism handles that; this phase's job is
   getting the structure right and screenshotting to confirm it, not managing baseline
   files by hand.)

## 2.1 Route checklist

**Rewritten in Phase 0 from the real repo** — the original list assumed one app at
`client/web` with `/app/*` `/admin/*` `/kiosk/*` routes. There are three deployed apps
with different addresses. See `docs/decisions/client-app-topology.md`. The *pages* below
are the same set the original list asked for, plus five real admin pages it never
mentioned, minus nothing. Route slugs for `design/` and test filenames are prefixed by
app (`shop-browse`, `admin-lockers`, `kiosk-welcome`) so the three apps never collide.

### `client/shop` — buyer/seller app (port 3000)
- [x] `/` — Landing / marketing
- [x] `/auth/login`, `/auth/register` — Auth. Reference captured 2026-09-22 from
      shadcn's `login-01` block (`design/templates/shop-auth-login.png`) — the gallery page
      itself embeds sandboxed preview iframes that never finish loading, same issue as the
      analytics charts; used the standalone view page instead
      (`.../view/new-york-v4/login-01`). Both pages match its centered-card structure.
      Found and fixed a real bug while verifying: `/auth/register` captured as a fully
      blank page — real DOM content existed (327 chars of text) but its mount-fade
      animation genuinely hadn't finished (`opacity: 0` measured via `getComputedStyle`)
      when `npm run screenshot` fired, because nothing in the tool ever waited for it.
      Fixed in the tool itself (`qa/scripts/screenshot.ts`), not the page — 11 pages
      across all three apps share this exact fade-in-on-mount pattern, so this was a
      systemic risk to every future screenshot, not a one-off. No overflow at 390 on
      either page.
- [x] `/browse` — Buyer browse grid (with filters)
- [x] `/item/[id]` — Item detail. Reference captured 2026-09-22 from HyperUI product
      cards (`design/templates/shop-item.png`); built page matches its gallery/sticky-
      buy-box structure, trust badge present, no overflow at 390.
- [x] `/sell` — Multi-step listing creation. Reference captured 2026-09-22 (shadcn's
      blocks gallery, `design/templates/shop-sell.png` — TEMPLATE-LINKS names this page
      generally rather than one specific block); the built stepper (item details →
      subscription plan → review → seller code) matches its card-based structural
      language. Added a real drag-drop zone with a live thumbnail preview to the photo
      field, which previously showed only a filename label — TEMPLATE-LINKS explicitly
      asked for both.

      **Found and fixed while verifying — item creation had never actually worked.**
      Driving a real submission (not reading the code) got a 400 from `POST /items` on
      two things at once: (1) the client appended flat FormData fields, but the route
      parses one JSON-encoded `data` field plus a separate `image` file
      (`server/src/routes/items.ts`) — every field arrived as an unparsed string; (2)
      `condition` sent human labels ("Like New") against a strict server enum
      (`NEW | LIKE_NEW | GOOD | FAIR`), and separately `price` was multiplied by 100
      (the wallet/PayMongo centavos convention, applied here by mistake — `Item.price`
      is `Decimal(10,2)`, plain pesos, no conversion). Fixed all three; a real
      submission now returns 201, and the confirmation screen — itself missing the
      actual `sellerCode` the kiosk's unlock endpoint requires, showing only the slot
      number — now shows the real code returned by the API the whole time but never
      wired into the client's `ApiItem` type. Verified with two real listings created
      end to end. No overflow at 390 on the form or the seller-code screen.

      Also found and fixed a systemic tool issue while investigating: `npm run
      screenshot` and `npm run find-overflow` both hung the full 60s on this page,
      because Next.js speculatively prefetches the bottom nav's `/browse` link and that
      background request doesn't settle inside Playwright's `networkidle` window — not
      a loop, confirmed by tracking every request; the page itself was fine. Both tools
      now use `waitUntil: 'load'` instead, matching Playwright's own guidance against
      `networkidle` for real apps with this kind of prefetching.

      New regression spec: `qa/tests/api-audit/item-creation.spec.ts` — pins the real
      `POST /items` contract directly against the API (correct shape succeeds and
      returns a seller code; the old broken shape is rejected; a real photo upload
      round-trips; an invalid condition is rejected), independent of the client, so a
      future change to either side that breaks the other is caught here. Self-cleaning:
      a fresh throwaway seller starts at ₱0 and creating an item charges the plan fee,
      discovered when the first version of this spec failed with "Insufficient wallet
      balance"; each test now funds itself through the real manual-top-up-and-approve
      path, then deletes what it created in `afterEach`. Written after this session's
      own manual verification runs (no cleanup) silently exhausted the shared 6-slot
      demo fleet and started 503ing every other `/sell` attempt with "No locker slots
      available" — confirmed empirically that `DELETE /items/:id` genuinely frees the
      slot for reassignment (create → delete → re-query the fleet), restored the fleet
      to its original state, and ran the spec three times back to back to confirm it
      is both stable and leaves no residue.
- [x] `/listings` — Seller's own listings. *(Endpoint name corrected 2026-09-23:
      `GET /api/items/seller/mine` is `Analyzation.md` §5's name for this and does not
      exist — the real route is `GET /api/items/my/listings`, already flagged as doc
      drift in `qa/tests/api-audit/_endpoints.ts`.)* Not in TEMPLATE-LINKS' original
      list; reused the TailAdmin data-table reference already captured for
      `/overview`/`/top-ups` (`design/templates/shop-listings.png`) — same structural
      pattern (filterable table + detail drawer), same source TEMPLATE-LINKS points
      admin pages at.

      Already substantially built (search, status filter, a details drawer). Found and
      fixed while verifying: a leftover `hover:bg-[#11203A]` from the pre-redesign dark
      blue-grey palette — a jarring navy flash on row hover in the warm beige UI, the
      only occurrence of that hex anywhere in the codebase — and the drawer showed the
      raw condition enum (`LIKE_NEW`) as plain text instead of a label, same class of
      bug as `/sell`'s review step, fixed the same way (shared `{value,label}` list, no
      second mapping). Added the seller code to the drawer for DRAFT items: the kiosk's
      unlock endpoint checks it, not the slot, and `/sell`'s confirmation screen shows
      it only once — a seller who navigated away had no way back to it. `getMyListings`
      already returns `sellerCode` for the caller's own items; just wasn't displayed.
      Verified with a real throwaway DRAFT listing (created, viewed in the drawer,
      confirmed the code shown matched the one the API returned, deleted to free the
      slot again). No overflow at 390.
- [x] `/history` — Buyer's order history + pickup-code display. Not in TEMPLATE-LINKS'
      original list; reused its named category (Preline/Flowbite timeline/activity-feed
      blocks, already the reference for the admin audit log) — captured Flowbite's
      blocks index (`design/templates/shop-history.png`), which happens to show real
      "Order Tracking"/"Order History"/"Review History" block categories directly on
      it.

      Already substantially built: Purchases/Sales tabs, expandable order cards with a
      visual timeline, pickup code, seller, and a real event feed, a star-rating review
      modal. Verified with real seed data throughout, not the empty demo accounts —
      `buyer@demo.com` has zero orders; found a seeded student account
      (`student02@demo.uclm.edu.ph`) with 6 real purchases and drove the actual page
      against it: both tabs, an expanded card with real slot/pickup code/seller/events,
      and — the one real mutation on this page — submitted a genuine review (5 stars +
      comment) through the UI, confirmed `POST /api/reviews` returned 201 and the card
      updated to "You reviewed this order" without a refresh. **No cleanup path exists
      for it** (`reviews.ts` has no DELETE route, by design — reviews aren't meant to be
      retractable) — it's a real, permanent, clearly-labelled QA row on demo/seed data
      only, not something a real user could see attributed to them; noting it here
      rather than leaving it undocumented. No overflow at 390.
- [x] `/wallet` — Balance, top-up, transaction ledger. Template reference captured
      2026-09-24 (TailAdmin, TEMPLATE-LINKS' named source for this page,
      `design/templates/shop-wallet.png`). Its top-up flow already redesigned for the
      manual GCash payments ruling (`docs/decisions/manual-payments.md`); the rest of
      the page — balance hero card, Cash Out tab, transaction ledger — was already
      built to the design system.

      Verified with real seed data (`student02`/`student05@demo.uclm.edu.ph`, real
      transaction history: holds, top-ups, a cashout), not the empty demo accounts.
      **Cash Out is `skipHappyPath: true` in the API audit — the same untested-happy-
      path shape that made `/sell` broken — so drove a real request through the UI**:
      `POST /wallet/cashout` → 201, balance debited immediately, a new PENDING row
      appeared in both the Cash Out tab's own history and the main ledger with a
      correctly formatted description. This one worked; denied it via the admin
      endpoint afterward to return the funds and keep the real admin queue clear.
      Also double-checked the `HOLD` ledger chip, which looked unstyled at a glance —
      `getComputedStyle` on the actual chip container (not its inner text span, which
      is transparent by design) showed a real `rgb(248, 236, 218)` background; correct,
      just low-contrast against the page at a glance, not a bug. No overflow at 390.
- [x] `/profile` — User profile / account settings. Not in TEMPLATE-LINKS' original
      list, and no clean structural match among the named references either — this is
      a mobile-style settings menu (grouped rows, icons, chevrons), not a dashboard or
      a form. Reused the shadcn blocks gallery already captured for `/sell`
      (`design/templates/shop-profile.png`) as the nearest general source rather than
      force-fitting a TailAdmin/Preline dashboard reference onto a page that isn't one.

      Already fully built: header card with tap-to-upload avatar, stats row, grouped
      menu sections, edit-profile and become-a-seller modals. Three real mutations,
      all driven through the actual UI on a throwaway account (never `buyer@demo.com`
      — the seller upgrade is explicitly irreversible, confirmed both in the modal's
      own copy and by testing it): `PATCH /api/users/me` (name change) → 200, UI
      updated live; `PATCH /api/users/me/role` → 200, real "You're now a Seller!"
      toast, nav gained a Sell tab and the menu grew a Selling section, live, no
      refresh. Avatar upload (`POST /api/users/me/avatar`) fails with a clear
      `Upload failed: fetch failed` toast — the same Supabase-placeholder environment
      limitation already established for item photos (`SUPABASE_URL` defaults to a
      placeholder domain nobody has real credentials for here); confirmed it fails
      gracefully rather than breaking the page, not a new finding. No overflow at 390.
- [ ] `/refunds/new` — Refund request flow. **Does not exist yet** — audit found no
      refund-request page in `client/shop`, though `POST /api/refunds` is implemented.
      Build it in this phase; it is not a new endpoint, only a missing UI.

### `client/admin` — admin panel (port 3002)
- [x] `/auth/login` — Admin auth. Same TEMPLATE-LINKS reference as shop auth (shadcn
      `login-01`, `design/templates/admin-auth-login.png`); already rebuilt light-surface
      with a proper centered card, icon, and labeled fields — matches structurally. No
      overflow at 390.
- [x] `/overview` — Dashboard overview (KPIs from `/api/reports/overview`, PLUS
      fleet-occupancy-right-now and platform-float KPI cards — `ADMIN-METRICS.md` §3).
      Reference captured 2026-09-22 from TailAdmin (`design/templates/admin-overview.png`);
      sidebar+topbar shell and KPI card row match. A `find-overflow` false positive on the
      refund table (flagged +61px at 390 while `document.documentElement.scrollWidth`
      measured exactly 390 — the table sits inside `ResponsiveTable`'s own scroll
      container, correctly clipped) was fixed in the tool itself; the page has no real
      overflow.
- [x] `/lockers` — 6-slot fleet status + unlock/lock/out-of-service controls, PLUS
      per-slot utilization/dwell-time/error-history (`ADMIN-METRICS.md` §2.1). Reference
      captured 2026-09-22 from Preline's IoT dashboard category
      (`design/templates/admin-lockers.png`, TEMPLATE-LINKS' secondary reference — a
      closer structural match than the generic TailAdmin page for a connected-device
      grid); the S-01…S-06 card grid matches, no overflow at 390.
- [x] `/monitor` — Live WS monitor, and the real home of kiosk control (owner redirect
      2026-09-25). Already had ESP health, `TEST_SOLENOID_UNLOCK/LOCK` (raw, no DB record)
      and `CAPTURE_SLOT` wired to the real `/ws/admin` protocol. Missing piece found by
      checking what the WS command surface actually covers vs what admin exposes:
      `REBOOT_ESP` had no UI anywhere. Added, behind a confirm dialog (rebooting drops
      all 6 slots briefly). Verified the full command set (`UNLOCK_SLOT`, `LOCK_SLOT`,
      `REBOOT_ESP`) at the protocol level with a real authenticated `/ws/admin` connection
      — correct ACK shape, `success:false` since no physical ESP is attached to local dev
      (the real board is bridged to the self-hosted deployment, not this machine).
      Template: reused `admin-lockers.png` (Preline IoT reference — same connected-device
      family). No overflow at 390.
- [x] `/lockers` — real gap found: "Unlock (Emergency)"/"Lock" only ever called
      `PATCH /:slotId/status`, which writes the DB status, audit log and `LOCKER_UPDATE`
      broadcast but — confirmed by reading `lockerService.updateSlotStatus` — never sends
      anything to the ESP32. An admin's "emergency unlock" did not physically unlock
      anything. Fixed: these two actions now also send the real `UNLOCK_SLOT`/`LOCK_SLOT`
      WS command (kept separate from Out-of-service/In-service, which share the same
      `EMPTY` status write but must NOT move the solenoid). Shows a plain warning when the
      ESP is offline instead of silently no-opping. No overflow at 390.
- [x] `/listings` — real API-wired (`itemsApi.adminAll/activate/remove`). **Found and
      fixed a real authorization bug**: `activateItem(itemId, sellerId)` only allowed the
      item's OWN seller to activate it, so admin's "Approve" button — the only real
      caller of this endpoint anywhere in the codebase — always 403'd. Mirrored
      `removeItem`'s existing owner-or-admin pattern. Verified end to end: created a real
      DRAFT item as a seller, approved it as admin (`DRAFT` → `ACTIVE`, 200), cleaned up.
      New regression test in `item-creation.spec.ts`. Also fixed the drawer showing the
      raw condition enum (same class of bug as shop `/sell`/`/listings`) by correcting
      admin's own stale `conditions` mock list (missing `NEW`, wrong shape) to match the
      real 4-value enum, and removed "Approve" from `PENDING` items — that status means
      "held for an in-progress order," not "awaiting moderation," and would always 400.
      No overflow at 390.
- [x] `/transactions` — real API-wired (`ordersApi.adminAll/complete`, admin-gated on the
      server). Order detail drawer, timeline, force-complete confirm dialog all real. No
      overflow at 390.
- [x] `/top-ups` *(new, 2026-09-19)* — manual top-up approval queue, required by the
      payments ruling (`docs/decisions/manual-payments.md`): approving is the only thing that
      credits a wallet while PayMongo is off. Built against TEMPLATE-LINKS `/admin/*`
      (TailAdmin review queue, same structure as `/cashouts`), real data, loading / empty /
      error states, screenshot-verified at 1440 and 390, no overflow. Reference captured
      2026-09-22, same TailAdmin source as `/overview`
      (`design/templates/admin-top-ups.png`); verified in real browsers end to end in the
      previous session (request → admin approve → wallet credited).
- [x] `/cashouts` — real API-wired (`cashoutsApi.adminAll/approve/deny`). Verified fully
      end to end with a throwaway seller (not seed data, to leave the 5 real seeded
      pending requests intact for future sessions): funded ₱500 via real manual top-up,
      requested a ₱300 GCash cashout (balance 500→200), denied it as admin through the
      exact route the page calls (`POST /cashouts/:id/deny`) — balance correctly returned
      to 500. No overflow at 390.
- [x] `/refunds` — real API-wired (`refundsApi.adminAll/process`). **Found the CV
      classification score TEMPLATE-LINKS asks for was completely missing** —
      `Refund.classificationResult` exists on the schema and the admin routes already
      return it (no `select` narrows it out), but no client anywhere typed or displayed
      it. Added as an additive, read-only field + a "CV Verification" block in the
      review drawer. Correcting an assumption formed only by reading code (only
      `POST /refunds/:id/process` ever writes this field, and nothing calls it with a
      value): querying the real `/refunds/admin/all` response directly showed seeded
      refunds DO carry a rich payload (confidence, decision, method_scores, quality_issues)
      — driven-and-screenshotted via a real drawer open, showing "Confidence: 82.99%,
      Decision: PENDING" against real data. Did not click Approve/Deny — the 4 pending
      refunds are finite seeded scenarios other pages/sessions may still need; that
      action path is already covered by `qa/tests/api-audit/refunds.spec.ts`. No overflow
      at 390.
- [x] `/users` — real API-wired (`usersApi.adminAll/update`). **`/users` UI has no delete
      action, and there is no delete-user route anywhere on the server** — the original
      checklist's "role/verify/delete" overstates what exists. Deliberately NOT built
      this session: hard-deleting a user cascades across orders/items/wallet
      history/refunds with no designed behaviour, which is exactly the kind of
      destructive, schema-shaped decision `CLAUDE.md` §2 says to propose, not add
      silently. Verify/role-toggle reviewed but not live-clicked, to avoid mutating real
      seed accounts' state. No overflow at 390.
- [x] `/reports` — expanded with the two ADMIN-METRICS.md §2.5/§2.6 tabs that had zero UI
      anywhere despite their backend being done since §2.1b: **Financial Health**
      (platform float as a liability, wallet holders, pending cashouts, payment success
      rate by method, top-ups by day) and **Users & Growth** (verified %, repeat
      buyer/seller rate, role breakdown, top sellers/buyers). Both driven via a real tab
      click and screenshotted with real numbers matching direct API calls exactly.

      **Two real bugs found and fixed along the way, neither in the new tabs themselves:**
      (1) adding two more tabs pushed the existing Tabs bar's natural content width past
      390px — HeroUI's Tabs root is `inline-flex` (shrink-to-fit) so it never respected
      its block ancestor's width, and the whole PAGE scrolled sideways
      (`documentElement.scrollWidth` measured 644 vs `clientWidth` 390), not just the
      tabList's own internal `overflow-x-scroll`. Fixed with `classNames.base: "w-full"`;
      re-measured at exactly 390=390 after. (2) The pre-existing "Sales" tab showed ₱0/0
      transactions despite 26 real completed orders — traced to `seed-dev-fixtures.ts`
      tagging the buyer's debit as `WalletTxnType.HOLD`, while the real `createOrder()`
      code path (confirmed by reading it) tags the identical event `PURCHASE`, the only
      type `/api/reports/daily`'s sales aggregation counts. Fixed the seed script for
      future re-seeds; did not re-seed the currently-running dev DB (too disruptive for
      what it's worth mid-session — other pages' verified state depends on it). No
      overflow at 390 on any of the six tabs.
- [x] `/audit` — real API-wired (`reportsApi.auditLogs`), read-only feed, filters work
      against real logged events (including this session's own LOGIN/ITEM_CREATED/
      ITEM_REMOVED entries). No overflow at 390.
- [x] `/settings` — real API-wired (`configApi.getPlatformFee/setPlatformFee`,
      `lockersApi.plans`/`updateSubscriptionPlan`, both admin-gated on the server).
      Real values shown (8% fee, matches the service-fee math verified on `/listings`).
      Did not click Save — would mutate shared platform config for the rest of the
      session's other verifications. Kiosk ad-slide config (Phase 4) and the System
      Status URL card (Phase 6 §6.4) are explicitly out of scope here, already tracked
      as open items in their own phases. No overflow at 390.
- [x] `/analytics/orders` *(new)* — funnel, hold-timing, time-to-sale, hour/day volume
      heatmap (`ADMIN-METRICS.md` §2.2)
- [x] `/analytics/verification` *(new)* — CV pipeline performance dashboard
      (`ADMIN-METRICS.md` §2.3)
- [x] `/analytics/inventory` *(new)* — category/condition breakdown, aging inventory,
      subscription plan mix (`ADMIN-METRICS.md` §2.4)

  *(All three analytics pages, 2026-09-22: TEMPLATE-LINKS gives one shared component
  source for the whole family, not a page each — `ui.shadcn.com/charts`. Its gallery page
  embeds ten sandboxed preview iframes that never reach `networkidle` and render blank;
  captured a single live chart-card example instead
  (`ui.shadcn.com/view/new-york-v4/chart-area-interactive`, real rendered SVG, verified by
  reading the saved PNG) and reused it for all three route slugs
  (`design/templates/admin-analytics-{orders,verification,inventory}.png`). Each built page
  matches the title+description header / KPI tiles / chart-card structure; no overflow at
  390.)*

### `client/kiosk` — touchscreen kiosk (port 3003)
- [ ] `/welcome` — Attract-loop/ad screen. This is the route the original checklist
      called `/kiosk/idle`; the motion spec in Phase 4 applies to it unchanged
- [ ] `/buy`, `/buy/login`, `/buy/browse`, `/buy/item/[id]`, `/buy/confirm`,
      `/buy/success` — Buyer pickup-code entry + unlock sequence
- [ ] `/sell`, `/sell/slot`, `/sell/code`, `/sell/place` — Seller drop-off flow +
      camera capture UI
- [ ] `/return` — Refund return + camera capture UI. **Does not exist yet**; build it

### All three apps
- [ ] 404 (`not-found.tsx`) — none of the three apps has one; each currently has only a
      root `error.tsx`
- [ ] Generic error boundary page — `error.tsx` exists in all three but is unstyled
- [ ] Offline/connection-lost state — kiosk especially needs a graceful "reconnecting to
      server…" state, not a blank screen, given it runs on WebSocket over
      Tailscale-routed connectivity

## 2.1b Admin metrics — backend work that precedes the new admin pages
Before touching any `/admin/analytics/*` page or the expanded `/admin`, `/admin/lockers`,
`/admin/reports`: do `ADMIN-METRICS.md` §5's verification checklist (confirm real column
names against the actual `schema.prisma`, confirm the classification-score JSON field
name, confirm whether `LOCKER_ERROR` events are persisted). Then implement the new
read-only endpoints it specifies — these are pre-approved per `CLAUDE.md` §2, not
something to pause and ask about:
- [x] `GET /api/reports/lockers`
- [x] `GET /api/reports/orders-funnel`
- [x] `GET /api/reports/verification`
- [x] `GET /api/reports/inventory`
- [x] `GET /api/reports/financial-health`
- [x] `GET /api/reports/users`
- [x] `GET /api/reports/activity` (only if no audit-log-listing endpoint already exists —
      verify first per `ADMIN-METRICS.md` §5's last item)
      *(Verified: `GET /api/reports/audit-logs` already exists in `routes/reports.ts`, so
      `/activity` was correctly NOT built. Ticked because the condition is resolved.)*
- [x] Each new endpoint gets the same admin-only auth + Zod validation pattern the
      existing 5 report endpoints already use (`Analyzation.md` §5/§7) — don't introduce a
      second pattern
      *(Repo wins, corrected 2026-09-13: the existing report endpoints use NO Zod — they
      coerce query params with `Number(req.query.x) || default`. The new endpoints match the
      real pattern, `authenticate, adminOnly`, and validate their one parameter the same
      way, with `?days` clamped to 1..365 in `windowDays()`. Adding Zod to only the new
      routes would have been the second pattern this item forbids.)*
- [x] Each new endpoint gets a Phase 0-style audit test added to
      `tests/api-audit/reports.spec.ts` (extends the suite Phase 0 §0.2 built, doesn't
      replace it)

## 2.2 Cross-cutting checks per page (don't treat these as optional polish)
- [~] Loading state (skeleton, not spinner-only, for anything with a recognizable shape —
      see Phase 3 for the shared skeleton system)
- [~] Empty state (zero listings, zero orders, zero refunds — each needs real copy and a
      small illustration/animation, not a bare "No data")
- [~] Error state (API failure, not just validation errors)
- [~] Responsive check: the buyer/seller web app needs to work on a phone (students browse
      on mobile) even though the kiosk is a fixed touchscreen — don't let kiosk-specific
      sizing leak into the general web app's responsive breakpoints

## Definition of done
- [ ] `docs/PROGRESS.md` updated: this phase marked complete, next phase named as the
      next concrete step (per `CLAUDE.md` §6) — do this before moving on or clearing context
- [ ] Every route above checked, each with a saved template + baseline screenshot pair
- [ ] `design/templates/` populated and committed for every route (baselines are
      established in Phase 5, not here)
- [ ] No page ships without a loading, empty, and error state
- [x] All 6–7 new report endpoints from §2.1b implemented, tested, and returning real
      data — no admin analytics page ships against mocked/placeholder numbers
