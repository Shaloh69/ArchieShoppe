/**
 * The endpoint inventory the Phase 0 §0.2 audit runs against.
 *
 * IMPORTANT: this table describes the API that ACTUALLY EXISTS, read off
 * server/src/routes/*.ts including multi-line route declarations — not the API documented
 * in Analyzation.md §5. The two differ substantially.
 *
 * `documented: false` marks an endpoint that exists but appears nowhere in
 * Analyzation.md. `MISSING_FROM_CODE` at the bottom records the reverse, which matters
 * more: the phase plans and parts of the client were written against endpoints that were
 * assumed to exist.
 *
 * `auth` records what the route's middleware chain ACTUALLY enforces, not what
 * Analyzation.md claims. Several routes documented as `Bearer` are in fact public; those
 * are called out individually and assessed in the audit report.
 */

import type { EndpointSpec } from './_helpers';

export const AUTH_ENDPOINTS: EndpointSpec[] = [
  { method: 'post', path: '/auth/register', auth: 'none', documented: true, skipHappyPath: true,
    invalidBody: { email: 'not-an-email' },
    notes: 'Happy path skipped: would create a real user row on every audit run.' },
  { method: 'post', path: '/auth/login', auth: 'none', documented: true,
    validBody: { email: 'buyer@demo.com', password: 'Demo1234!' },
    invalidBody: { email: 'not-an-email' } },
  { method: 'post', path: '/auth/refresh', auth: 'none', documented: true, skipHappyPath: true,
    notes: 'Needs the HTTP-only refresh cookie; exercised directly in auth.spec.ts.' },
  { method: 'post', path: '/auth/logout', auth: 'none', documented: true, skipHappyPath: true,
    notes: 'Documented as Bearer, actually PUBLIC — it revokes by cookie, not by token.' },
  { method: 'get', path: '/auth/me', auth: 'user', documented: true },
];

export const ITEM_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/items', auth: 'none', documented: true,
    notes: 'Documented as Bearer; actually public. Browse is anonymous-readable.' },
  { method: 'get', path: '/items/plans', auth: 'none', documented: false },
  { method: 'get', path: '/items/my/listings', auth: 'user', documented: false,
    notes: 'Analyzation.md §5 calls this GET /api/items/seller/mine, which does not exist.' },
  { method: 'get', path: '/items/admin/all', auth: 'admin', documented: false },
  { method: 'post', path: '/items', auth: 'user', documented: true, skipHappyPath: true,
    invalidBody: { title: '' },
    notes: 'multipart (upload middleware). Happy path skipped: creates a real listing.' },
  { method: 'post', path: '/items/verify-seller-code', auth: 'none', documented: false,
    skipHappyPath: true, invalidBody: {},
    notes: 'Kiosk seller-code check, deliberately unauthenticated. Brute-force surface assessed in the audit report.' },
  { method: 'patch', path: '/items/does-not-exist', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E8.4: the seller edits their own listing; item-edit.spec.ts.' },
  { method: 'patch', path: '/items/does-not-exist/activate', auth: 'user', documented: false,
    skipHappyPath: true },
  { method: 'delete', path: '/items/does-not-exist', auth: 'user', documented: true,
    skipHappyPath: true },
];

export const WALLET_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/wallet/balance', auth: 'user', documented: false,
    notes: 'Analyzation.md §5 documents one GET /api/wallet returning balance + ledger.' },
  { method: 'get', path: '/wallet/transactions', auth: 'user', documented: false },
  { method: 'get', path: '/wallet/payments', auth: 'user', documented: false },
  { method: 'get', path: '/wallet/cashouts', auth: 'user', documented: false },
  { method: 'post', path: '/wallet/top-up', auth: 'user', documented: true, skipHappyPath: true,
    invalidBody: { amount: -50 },
    notes: 'Happy path skipped here: it queues a request in the admin top-up queue. '
      + 'Exercised on throwaway accounts in manual-topup.spec.ts.' },
  // Added 2026-09-19 with the manual-payments ruling (docs/decisions/manual-payments.md).
  { method: 'get', path: '/wallet/payment-options', auth: 'user', documented: false },
  { method: 'get', path: '/wallet/admin/top-ups', auth: 'admin', documented: false },
  { method: 'post', path: '/wallet/admin/top-ups/does-not-exist/approve', auth: 'admin', documented: false,
    skipHappyPath: true, notes: 'Credits a wallet. Exercised properly in manual-topup.spec.ts.' },
  { method: 'post', path: '/wallet/admin/top-ups/does-not-exist/reject', auth: 'admin', documented: false,
    skipHappyPath: true },
  // Owner request 2026-10-26: the admin money page (docs/decisions/manual-money-only.md).
  { method: 'get', path: '/reports/money', auth: 'admin', documented: false },
  { method: 'post', path: '/wallet/cashout', auth: 'user', documented: false, skipHappyPath: true,
    invalidBody: { amount: -1 } },
];

export const ORDER_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/orders/my/purchases', auth: 'user', documented: false },
  { method: 'get', path: '/orders/my/sales', auth: 'user', documented: false },
  { method: 'get', path: '/orders/admin/all', auth: 'admin', documented: false },
  { method: 'get', path: '/orders/admin/does-not-exist/detail', auth: 'admin', documented: false, skipHappyPath: true },
  { method: 'get', path: '/orders/does-not-exist', auth: 'user', documented: true,
    skipHappyPath: true },
  { method: 'post', path: '/orders', auth: 'user', documented: true, skipHappyPath: true,
    invalidBody: {},
    notes: 'Happy path skipped: spends real wallet balance and occupies a slot.' },
  { method: 'post', path: '/orders/does-not-exist/complete', auth: 'admin', documented: false,
    skipHappyPath: true },
];

export const LOCKER_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/lockers', auth: 'none', documented: true,
    notes: 'Documented as Bearer; actually public. Whole fleet status is anonymous-readable.' },
  { method: 'get', path: '/lockers/plans', auth: 'none', documented: false },
  { method: 'get', path: '/lockers/S-01', auth: 'none', documented: true,
    notes: 'Public. Exposes per-slot status without auth.' },
  { method: 'get', path: '/lockers/camera-assignments', auth: 'admin', documented: false,
    notes: 'Phase 4 §4.4: per-slot camera mapping already has admin endpoints.' },
  { method: 'patch', path: '/lockers/camera-assignments/S-01', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: { cameraIndex: 'left one' } },
  { method: 'get', path: '/lockers/camera-status', auth: 'admin', documented: false,
    notes: 'Phase 5E E8.2: camera service state + each locker camera and last test. lockers-camera-test.spec.ts.' },
  { method: 'post', path: '/lockers/S-01/camera-test', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: { cameraIndex: 'left one' },
    notes: 'Phase 5E E8.2: one test frame from the kiosk camera (needs the camera server; lockers-camera-test.spec.ts plays it).' },
  { method: 'get', path: '/lockers/S-01/events', auth: 'admin', documented: false,
    notes: 'Backs ADMIN-METRICS.md §2.1 per-slot history.' },
  { method: 'get', path: '/lockers/S-01/captures', auth: 'user', documented: false },
  { method: 'patch', path: '/lockers/S-01/status', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: {},
    notes: 'THE admin locker control endpoint. Replaces the five separate unlock/lock/out-of-service/in-service/reconcile routes Analyzation.md §5 documents.' },
  { method: 'patch', path: '/lockers/plans/does-not-exist', auth: 'admin', documented: false,
    skipHappyPath: true },
  { method: 'post', path: '/lockers/S-01/capture', auth: 'user', documented: false,
    skipHappyPath: true, notes: 'multipart image upload from the kiosk.' },
];

export const REFUND_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/refunds/admin/all', auth: 'admin', documented: false,
    notes: 'Analyzation.md §5 documents GET /api/refunds; the real path is /admin/all.' },
  { method: 'get', path: '/refunds/does-not-exist', auth: 'user', documented: true,
    skipHappyPath: true },
  { method: 'post', path: '/refunds', auth: 'user', documented: true, skipHappyPath: true,
    invalidBody: {} },
  { method: 'post', path: '/refunds/does-not-exist/process', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: {},
    notes: 'Replaces the documented separate /approve and /deny endpoints.' },
  { method: 'post', path: '/refunds/expire-overdue', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E1.1: runs the return-deadline sweep now (settles sales); covered by return-deadline.spec.ts.' },
  { method: 'post', path: '/refunds/does-not-exist/evidence', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E11.1: photos and videos from the buyer (multipart); refund-reason-evidence.spec.ts.' },
  { method: 'get', path: '/refunds/does-not-exist/review', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E1.2: the admin return review; covered by refund-review.spec.ts.' },
  { method: 'get', path: '/subscriptions/mine', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E2: locker subscriptions; covered by subscriptions.spec.ts.' },
  { method: 'get', path: '/subscriptions/admin/all', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E2: admin subscriptions list; covered by subscriptions.spec.ts.' },
  { method: 'get', path: '/penalties/mine', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E3: penalties; covered by penalties.spec.ts.' },
  { method: 'get', path: '/penalties/admin/all', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E3: admin penalties list; covered by penalties.spec.ts.' },
  { method: 'get', path: '/openings/admin', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E4: locker openings; covered by openings.spec.ts.' },
  { method: 'get', path: '/stock/reports', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E5.2: stock shortfall reports; covered by stock-counts.spec.ts.' },
  { method: 'get', path: '/problem-reports', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E11.16/E11.18: the admin problem-report queue; covered by problem-reports.spec.ts.' },
  { method: 'get', path: '/problem-reports/mine', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E11.16/E11.18: the reporter own reports; covered by problem-reports.spec.ts.' },
  { method: 'get', path: '/payments/options', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E6: the GCash QR and account; covered by payment-proofs.spec.ts.' },
  { method: 'get', path: '/payments/proofs/mine', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E6: the payer\'s proofs; covered by payment-proofs.spec.ts.' },
  { method: 'get', path: '/payments/proofs', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E6: the admin proof queue; covered by payment-proofs.spec.ts.' },
  { method: 'get', path: '/chat/threads', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E7: listing chat; covered by chat.spec.ts.' },
  { method: 'get', path: '/chat/unread', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E7: unread chat messages; covered by chat.spec.ts.' },
  { method: 'get', path: '/chat/admin/reports', auth: 'admin', documented: false, skipHappyPath: true,
    notes: 'Phase 5E E7: reported chat messages; covered by chat.spec.ts.' },
];

export const USER_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/users/admin/all', auth: 'admin', documented: false },
  { method: 'get', path: '/users/admin/does-not-exist', auth: 'admin', documented: false,
    skipHappyPath: true },
  { method: 'patch', path: '/users/admin/does-not-exist', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: { role: 'SUPERADMIN' } },
  { method: 'patch', path: '/users/me', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Deliberately no invalidBody here: this route field-whitelists rather than validating, so a bad email returns 200 with the value silently ignored. Pinned in users.spec.ts as real behaviour, and reported as a minor finding.' },
  { method: 'patch', path: '/users/me/role', auth: 'user', documented: false, skipHappyPath: true,
    notes: 'Self-service BUYER->SELLER upgrade. Verified safe: the target role is hardcoded to SELLER and non-BUYER callers are refused, so it is not a privilege-escalation path. Asserted explicitly in users.spec.ts.' },
  { method: 'post', path: '/users/me/avatar', auth: 'user', documented: false,
    skipHappyPath: true, notes: 'multipart avatar upload.' },
];

export const REPORT_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/reports/overview', auth: 'admin', documented: true,
    notes: 'Already returns totalSlots + occupiedSlots, so ADMIN-METRICS.md §3s fleet-occupancy KPI has a source today.' },
  { method: 'get', path: '/reports/transactions', auth: 'admin', documented: false },
  { method: 'get', path: '/reports/audit-logs', auth: 'admin', documented: false,
    notes: 'Resolves ADMIN-METRICS.md §5s last item: an audit-log listing endpoint ALREADY EXISTS, so §2.7 does not need a new one.' },
  { method: 'get', path: '/reports/daily', auth: 'admin', documented: false },

  // ── Phase 2 §2.1b ────────────────────────────────────────────────────────────
  // Four of these were DOCUMENTED in Analyzation.md §5 and ADMIN-METRICS.md §1 told us
  // not to rebuild them — but they never existed. They are built now, so they move out of
  // MISSING_FROM_CODE and into the live inventory.
  { method: 'get', path: '/reports/sales', auth: 'admin', documented: true,
    notes: 'Counts orders, not wallet rows — deliberately will not agree with /reports/daily.' },
  { method: 'get', path: '/reports/commissions', auth: 'admin', documented: true },
  { method: 'get', path: '/reports/refunds', auth: 'admin', documented: true,
    notes: 'Windowed on requestedAt, not createdAt — refunds have no createdAt column.' },
  { method: 'get', path: '/reports/payouts', auth: 'admin', documented: true },

  // ── ADMIN-METRICS.md §2.1-2.6, genuinely new ────────────────────────────────
  { method: 'get', path: '/reports/lockers', auth: 'admin', documented: false,
    notes: 'Per-slot utilisation, dwell, turnover, downtime and error counts.' },
  { method: 'get', path: '/reports/orders-funnel', auth: 'admin', documented: false,
    notes: 'Six OrderStatus values, not the three §2.2 assumed. Hold timing reads the order_events completion row.' },
  { method: 'get', path: '/reports/verification', auth: 'admin', documented: false,
    notes: 'Reads `confidence` (0-100), verified against the Python VerificationResponse.' },
  { method: 'get', path: '/reports/inventory', auth: 'admin', documented: false },
  { method: 'get', path: '/reports/financial-health', auth: 'admin', documented: false },
  { method: 'get', path: '/reports/users', auth: 'admin', documented: false },
];

export const MISC_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/config', auth: 'none', documented: false },
  { method: 'get', path: '/config/platform-fee', auth: 'none', documented: false },
  { method: 'get', path: '/config/shop-url', auth: 'none', documented: false },
  { method: 'patch', path: '/config/platform-fee', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: { value: 'free' } },
  { method: 'get', path: '/wishlist', auth: 'user', documented: false },
  { method: 'post', path: '/wishlist/does-not-exist', auth: 'user', documented: false,
    skipHappyPath: true },
  { method: 'delete', path: '/wishlist/does-not-exist', auth: 'user', documented: false,
    skipHappyPath: true },
  { method: 'get', path: '/reviews?sellerId=does-not-exist', auth: 'none', documented: false,
    notes: 'Requires a sellerId query param — returns 400 without one.' },
  { method: 'post', path: '/reviews', auth: 'user', documented: false, skipHappyPath: true,
    invalidBody: { rating: 99 } },
  { method: 'get', path: '/cashouts/admin/all', auth: 'admin', documented: false },
  { method: 'post', path: '/cashouts/does-not-exist/approve', auth: 'admin', documented: false,
    skipHappyPath: true },
  { method: 'post', path: '/cashouts/does-not-exist/deny', auth: 'admin', documented: false,
    skipHappyPath: true },
];

// Phase 4 §4.2: kiosk attract-loop ad content, now admin-configurable instead of
// hardcoded in client/kiosk/app/welcome/page.tsx.
export const KIOSK_AD_SLIDE_ENDPOINTS: EndpointSpec[] = [
  { method: 'get', path: '/kiosk-ad-slides', auth: 'none', documented: false,
    notes: 'The kiosk attract loop fetches its own slide content with no auth, same as /lockers and /config.' },
  { method: 'get', path: '/kiosk-ad-slides/all', auth: 'admin', documented: false,
    notes: 'Includes inactive slides, for the admin management page.' },
  { method: 'post', path: '/kiosk-ad-slides', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: { heading: '' },
    notes: 'Happy path skipped: would create a real slide row on every audit run.' },
  { method: 'patch', path: '/kiosk-ad-slides/does-not-exist', auth: 'admin', documented: false,
    skipHappyPath: true, invalidBody: { durationMs: 10 } },
  { method: 'delete', path: '/kiosk-ad-slides/does-not-exist', auth: 'admin', documented: false,
    skipHappyPath: true },
];

export const ALL_ENDPOINTS: EndpointSpec[] = [
  ...AUTH_ENDPOINTS,
  ...ITEM_ENDPOINTS,
  ...WALLET_ENDPOINTS,
  ...ORDER_ENDPOINTS,
  ...LOCKER_ENDPOINTS,
  ...REFUND_ENDPOINTS,
  ...USER_ENDPOINTS,
  ...REPORT_ENDPOINTS,
  ...MISC_ENDPOINTS,
  ...KIOSK_AD_SLIDE_ENDPOINTS,
];

/**
 * Documented in Analyzation.md §5 but ABSENT from server/src/routes/*.ts.
 *
 * This is the important half of the audit. Anything here that the client calls is a live
 * bug; anything here that a phase file assumes is a planning correction. Asserted in
 * documented-vs-actual.spec.ts so the list cannot silently rot as endpoints get added.
 */
export const MISSING_FROM_CODE = [
  // NOTE: /api/reports/sales, /commissions, /refunds and /payouts used to be here. Phase 2
  // §2.1b built them, so they moved into REPORT_ENDPOINTS above. That move is the whole
  // point of this list being asserted rather than prose.
  // PATCH /api/items/:id: built 2026-11-10 (Phase 5E E8.4, docs/decisions/listing-edit.md), so it left this list.
  { path: 'POST /api/items/:id/image', note: 'Image upload is folded into POST /api/items (multipart); storage is Supabase, not local disk.' },
  { path: 'GET /api/items/seller/mine', note: 'Real path is GET /api/items/my/listings.' },
  { path: 'GET /api/wallet', note: 'Split into /wallet/balance and /wallet/transactions.' },
  { path: 'POST /api/wallet/topup', note: 'Real path is /wallet/top-up (hyphenated).' },
  { path: 'GET /api/wallet/topup/status/:sessionId', note: 'Never existed; the QR Ph status route it resembled was removed with PayMongo (2026-10-26).' },
  { path: 'GET /api/orders', note: 'Split into /orders/my/purchases and /orders/my/sales.' },
  { path: 'POST /api/orders/:id/validate-code', note: 'Buyer pickup-code validation is NOT REST — it arrives as a PERSONAL_CODE_ENTERED WebSocket message from the ESP32 keypad.' },
  { path: 'POST /api/orders/:id/cancel', note: 'No cancel endpoint exists, though OrderStatus includes CANCELLED.' },
  { path: 'GET /api/lockers/available', note: 'Does not exist; clients must filter GET /api/lockers themselves.' },
  { path: 'POST /api/lockers/:slotId/unlock', note: 'Superseded by PATCH /api/lockers/:slotId/status, plus UNLOCK_SLOT over /ws/admin for the live command.' },
  { path: 'POST /api/lockers/:slotId/lock', note: 'Superseded by PATCH /api/lockers/:slotId/status and LOCK_SLOT over /ws/admin.' },
  { path: 'POST /api/lockers/:slotId/out-of-service', note: 'Superseded by PATCH /api/lockers/:slotId/status with status=OUT_OF_SERVICE.' },
  { path: 'POST /api/lockers/:slotId/in-service', note: 'Same — a status PATCH, not its own route.' },
  { path: 'POST /api/lockers/:slotId/reconcile', note: 'Does not exist in any form. Relevant to the slot-leak bug in the audit report.' },
  { path: 'POST /api/lockers/rent', note: 'Slot rental happens through PATCH /api/items/:id/activate instead.' },
  { path: 'GET /api/refunds', note: 'Real path is /refunds/admin/all.' },
  { path: 'POST /api/refunds/:id/approve', note: 'Merged into POST /refunds/:id/process.' },
  { path: 'POST /api/refunds/:id/deny', note: 'Merged into POST /refunds/:id/process.' },
  { path: 'GET /api/users', note: 'Real path is /users/admin/all.' },
  { path: 'GET /api/users/:id', note: 'Real path is /users/admin/:id.' },
  { path: 'PATCH /api/users/:id/role', note: 'Folded into PATCH /users/admin/:id.' },
  { path: 'PATCH /api/users/:id/verify', note: 'Folded into PATCH /users/admin/:id.' },
  { path: 'DELETE /api/users/:id', note: 'No delete-user endpoint exists. Phase 2s /admin/users page cannot ship a delete action against it.' },
] as const;
