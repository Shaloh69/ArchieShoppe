# PHASE 5E — Return process, locker subscriptions, stock, recordings, penalties, manual payments with QR, chat, and their admin (owner-directed, 2026-11-08)

**Owner, 2026-11-08 (session 10), in order of the messages:**
1. "The Return Process" (docs/decisions/next-session-return-camera-engirent.md).
2. "a seller can sell multiple items in one Locker but only one type of item … add 5 resistors in stock … Sellers can also check
   stock and add stock open the locker if stock is correct and will report and check the last user that stealed … A Live video Feed
   recording Everytime the Seller and admin can check if how many items are really taken out"
3. "if a seller wants to sell a new kind of item and already has a locker subscribed they can use that instead of buying a new
   subscription. Add also a subscriptions page … Every User can have multiple Locker Subscriptions"
4. "Can reuse and can Replace and overwrite the old listing if the seller wishes. Add Live Chat to the Listings to the sellers and
   buyers as well. Base on these new features update the admin accordingly to manage all of these"
5. "kiosk wont be returning soon. So lets build the rest my request will be first and then the rest … recording while a locker is
   open recordings can last up to 10 minutes separate from the locker unlock and lock back to really check if the user Closed the
   Locker. Also adopt Engirent's Penalties Add new ones also. And for money Payment Adopt Engirent's Current Manual money and QR code
   Submission to admin … Work on the kiosk later, let's add these first: the Return process and the rest of my request"

**Order (owner):** these requests first, the kiosk pages after. The kiosk PC is away for a while: anything that needs the hardware is
built and tested against fakes (the fake camera server over /ws/camera, the fake board) and its hardware check goes on the owed list.

**Rules that do not relax:** CLAUDE.md §1 (references for every NEW shop page, works + visual gates; admin's NEW pages built from the
template with 390/768/1440 baselines; admin's existing pages keep their look), §2 (additive backend only: new tables, nullable
columns, new routes; every new endpoint API-tested before its page: happy path, auth/role, validation, the money or state
invariant), §1 rule 2a (owner 2026-11-08: every new UI feature or page follows the references and designs already used:
composed from the gated template, citing the items it reuses). Money changes get concurrency tests (two requests at once, one wins) like refund-settlement.spec.ts.

Design record: `docs/decisions/locker-stock-and-open-recording.md` (subscriptions, reuse/replace, stock, openings, recording, chat,
admin). Penalties and payments: `docs/decisions/penalties-and-manual-payments.md` (write it in E3/E5 before code).

## E1 — Return process (rest of it, web side)

Done in session 10: refund PROCESSING on return + `POST /api/orders/kiosk-return` + optional `refund` on verify-personal-code +
RETURN compared with the item's own drop-off photo (docs/decisions/kiosk-return-process.md, API 4/4); kiosk /return screen written
(switching and gating it is kiosk work, E10).

- [x] **E1.1 Return deadline.** DONE 2026-11-08: `expireUnreturnedRefunds` (cron + admin `POST /api/refunds/expire-overdue`),
      15-min kiosk grace, kiosk-return 409 on a lost race; return-deadline.spec.ts 5/5 (both race winners seen);
      docs/decisions/return-deadline.md. A refund REQUESTED whose item is not back within the return window (24 h, a platform config value)
      expires: refund DENIED with note "not returned in time", the sale settles (completeOrder), buyer and seller told. Cron beside
      the hold-release cron, conditional update (an item returned at the same moment wins). API test: the race, the settlement once.
- [x] **E1.2 Return review endpoint (admin).** DONE 2026-11-08: refund-review.spec.ts 3/3, docs/decisions/return-review.md. `GET /api/refunds/:id/review`: the drop-off photo, the return photo(s), the vision
      comparison (score, verdict), the ITEM_RETURNED event, the opening recording (E4) when there is one. API test: admin only.
- [x] **E1.3 Admin Return review page (NEW admin page, template)** DONE 2026-11-08: /refunds/[id], gates PASS 9/9 for
      components/photo-compare, components/event-timeline and pages/admin-refund-id (the penalty on deny comes with E3; the
      link from the /refunds rows comes with E8.1). beside /refunds: photos side by side, comparison, approve / deny
      with a reason, issue a penalty (E3) on deny for a wrong or damaged item. Works spec + 390/768/1440 baselines + gate.
- [x] **E1.4 Shop: the buyer's return status** DONE 2026-11-08 (`a6aaa61`; pages/shop-history re-gated PASS 9/9). on the purchase (rebuilt shop page it lives on): "Bring it back by <deadline>",
      "Returned, being checked", decided; the seller sees the same on the sale. Works + visual re-gate of that page.

## E2 — Locker subscriptions (owned by the user, several each, reuse or replace)

- [x] **E2.1 Migration** DONE 2026-11-08 (`20261108120000_locker_subscriptions`, `..130000_..._rented_with`, applied locally;
      backfill verified: 3 slot-holding items, 3 linked). (local DB first): `LockerSubscription` (user, slot, plan, startsAt, endsAt, status), nullable
      `Item.lockerSubscriptionId`; backfill one subscription per current listing that holds a slot. Old code paths keep working.
- [x] **E2.2 API** DONE 2026-11-08: subscriptions.spec.ts 10/10, full API audit 310/310; docs/decisions/locker-subscriptions.md.: `GET /api/subscriptions/mine`, `POST /api/subscriptions` (rent a locker: charges the plan from the wallet, as the
      listing does today), `POST /:id/renew`, `POST /:id/end`; listing create accepts `lockerSubscriptionId` (reuse: no charge) and
      `replaceItemId` (replace: the old listing ENDED, refused while it has a HELD/REFUND_REQUESTED order). Expiry cron moves to
      subscriptions. API tests: the charge once, reuse charges nothing, replace refused with an open order, two listings racing for
      one subscription.
- [x] **E2.3 Shop Subscriptions page (NEW, references first)** DONE 2026-11-08: /lockers (pages/shop-lockers PASS 9/9) and the sell
      form locker choice (pages/shop-sell re-gated PASS 9/9). + sell form "Use my locker / Rent a new one / Replace". Gates.
- [x] **E2.4 Admin Subscriptions page (NEW, template)** DONE 2026-11-08: /subscriptions, pages/admin-subscriptions PASS 9/9.: per user and per locker, extend, end, history. Gate.

## E3 — Penalties (EngiRent's, adapted, plus new ones)

From EngiRent (rental-shaped there; adapted to a resale locker): the wrong-item fee that rises with each offence, a second offence
suspends the account until an admin reviews it (`restrictedUntilReviewAt`), late fees, damage fees, an admin-issued penalty with a
reason, waiver by an admin, everything paid manually or from the wallet and shown as owed until paid.

- [x] **E3.1 Decision record** DONE 2026-11-08 (docs/decisions/penalties-and-manual-payments.md; amounts are config defaults
      for the owner to confirm) `docs/decisions/penalties-and-manual-payments.md`: the list and amounts (owner to confirm amounts;
      defaults as platform config): wrong or damaged item returned (escalating; 2nd = suspension until review); return not made in
      time (E1.1); locker left open (E4 recording or the door state shows it open after the session); took more units than paid
      (E5 count shortfall attributed to an opening: the missing units' price + a fee); seller never dropped off an approved listing
      within 48 h; seller never collected an ended/expired locker's item (per day); repeated no-show buyer. Who may issue, waive,
      appeal.
- [x] **E3.2 Migration + API** DONE 2026-11-08 (`20261108140000_penalties`; penalties.spec.ts 5/5, API audit 318/318; /money counts
      paid penalties in earned so the books stay balanced; auto-issue hooks land with E4/E5 and the Return review deny): `Penalty` (user, kind, amount, status OPEN/PAID/WAIVED, reason, refs to order/item/opening, issuedBy,
      dueAt), nullable `User.restrictedUntilReviewAt`; pay from wallet (`POST /api/penalties/:id/pay`, debit once), pay by GCash proof
      (E6), admin issue/waive, auto-issue hooks (E1.1, E4, E5). **Found 2026-11-11: the three SYSTEM penalties the decision record lists (NO_DROP_OFF hourly, UNCOLLECTED_ITEM daily, REPEAT_NO_SHOW) were never hooked to anything: E11.21.** A restricted user cannot buy, list or open a locker (the API refuses,
      the shop says why). API tests: paid once under a race, waiver credits nothing, restriction enforced on every action.
- [x] **E3.3 Shop: My penalties** DONE 2026-11-08: /penalties + the hold/owed banner under the nav, pages/shop-penalties PASS 9/9. (on the account area; references first) and the restriction banner. Gate.
- [x] **E3.4 Admin Penalties page (NEW, template)** DONE 2026-11-08: /penalties, pages/admin-penalties PASS 9/9.: issue, waive, see owed, lift a suspension after review. Gate.

## E4 — Locker openings and recordings (up to 10 minutes, separate from unlock/lock)

- [x] **E4.1 Migration + API** DONE 2026-11-08 (`20261108150000_locker_openings`; every unlock path records one; openings.spec.ts
      4/4 with a fake camera server; API audit 325/325): `LockerOpening` (slot, who, role, order/item, expected quantity, unlockedAt, recordingStartedAt,
      recordingEndedAt, recordingUrl, closedConfirmed). Every UNLOCK_SLOT path creates one.
- [~] **E4.2 camera_server `RECORD_SLOT {openingId, slotId, cameraIndex, maxSeconds: 600}`** (additive WS message): records from the
      unlock, independently of the lock relocking, until the door is seen closed or 10 minutes pass; uploads the clip (MJPEG/AVI at
      640x480 to stay small) as `RECORDING_RESULT`. One stream per camera (measured limit): a capture on that slot waits or uses the
      recording's last frame. Unit tests with the fake VideoCapture; API test with the fake camera server. Hardware check owed.
      2026-11-08: built (camera_server/recorder.py, main.py RECORD_SLOT/STOP_RECORDING, upload over HTTP); test_recorder.py 7 +
      test_camera_manager.py 8 pass; the Python upload against the real local API: 200 with the key, 401 without. [~] only for the
      real-camera recording on the kiosk PC (E10.2).
- [x] **E4.3 Privacy + retention** DONE 2026-11-08 (docs/decisions/locker-openings-and-recordings.md: admins + that
      locker's seller, 30 days then the file is deleted and the row kept as DELETED, hourly cron; tested) in the decision record (admin and that locker's seller only; 30 days; a notice while recording).
- [x] **E4.4 Admin Openings page (NEW, template)** DONE 2026-11-08: /openings, pages/admin-openings PASS 9/9 (the seller's view of
      their own locker's openings comes with E5.3).: per locker timeline, play the clip, mark "closed properly" / "left open" (issues
      the E3 penalty). Seller sees their own locker's openings in E5's stock view. Gate.

## E5 — Stock (several units of one item per locker)

- [x] **E5.1 Migration + API** DONE 2026-11-08 (`20261108160000_stock`; stock.spec.ts 4/4 incl. the oversell race; API audit 331/331): nullable `Item.stock`, `Order.quantity`; purchase decrements stock conditionally (stock ≥ qty), the
      item is PENDING/SOLD only at 0; payouts and refunds per order; a refund returns its units when the item is back. API tests: the
      oversell race (two buyers, last unit), settlement and refunds with quantity.
- [x] **E5.2 Stock counts** DONE 2026-11-08 (`20261108170000_stock_counts`; restock, count, reports with the openings since the last
      count, resolve with a STOCK_SHORTFALL penalty; stock-counts.spec.ts 3/3): `StockCount`; `POST /api/items/:id/stock/count` and `/restock` (seller, at the locker; until the kiosk
      returns, from the shop with the opening recorded when the kiosk is back); a shortfall opens a report with the openings since the
      last count and their recordings. API tests.
- [x] **E5.3 Shop** DONE 2026-11-09 (pages/shop-sell, pages/shop-item-id, pages/shop-listings PASS 9/9): sell form quantity, item page "N in stock" + quantity picker, My Listings stock/restock/count/reports. Gates.
- [x] **E5.4 Admin Stock & reports page (NEW, template)**. Gate. DONE 2026-11-08 (session 13): /stock, pages/admin-stock PASS 9/9.

## E6 — Manual payments with a GCash QR and proof submission (EngiRent's flow)

- [x] **E6.1 API**: the admin uploads the platform's GCash QR (and name/number) in settings (`GET /api/payments/options` returns the QR
      url); a top-up (and a penalty payment) takes the payer's GCash reference number + a proof screenshot (nullable columns or a
      `PaymentProof` table); the admin queue shows them; reject needs a reason and the payer can resubmit. Duplicate reference numbers
      are flagged. API tests: proof required fields, one approval credits once, duplicate reference flagged.
      Done 2026-11-08: `payment_proofs` + `/api/payments` (options with the QR, proofs for top-ups and penalties, accept/reject),
      `qa/tests/api-audit/payment-proofs.spec.ts` 6/6, full API audit 346/346 serial (`--workers=1`: in parallel the audit
      runs out of free lockers locally, see PROGRESS). `docs/decisions/gcash-qr-and-proofs.md`.
- [x] **E6.2 Shop: Top up** DONE 2026-11-08 (session 13: components/top-up-form, pages/shop-wallet, pages/shop-penalties PASS 9/9) shows the QR, the amount, the reference field and the upload; status "waiting for confirmation" /
      rejected with the reason / credited. Re-gate the wallet page.
- [x] **E6.3 Admin** (DONE 2026-11-08, session 13: NEW /payment-proofs with the QR card, pages/admin-payment-proofs PASS 9/9): the existing /top-ups queue keeps its layout but gains the proof columns only if that moves no baseline;
      otherwise a NEW "Payment proofs" page from the template. Settings: the QR upload. Gate.

## E7 — Live chat on listings

- [x] **E7.1 Migration + API + WS**: `ChatThread` (listing, buyer, seller), `ChatMessage`; REST history and send; `/ws/chat` (token
      auth) for live delivery; unread counts; report and block; rate limit; a warning before sending something shaped like a code.
      API + WS tests: only the two parties read a thread, blocked users cannot send.
      Done 2026-11-08: chat_threads/chat_messages/chat_blocks + users.chatMutedUntil, /api/chat, /ws/chat (delivery only),
      `qa/tests/api-audit/chat.spec.ts` 7/7, full API audit 357/357 (`--workers=1`). `docs/decisions/listing-chat.md`.
- [x] **E7.2 Shop** DONE 2026-11-09 (components/chat-thread, pages/shop-messages, pages/shop-item-id PASS 9/9): "Message seller" on the item page, a Messages page (NEW, references first). Gates. BUILT 2026-11-08 (session 13): components/chat-thread (Jetchat + Chatwoot refs), /messages, nav entry; works 2/2 + 3/3.
- [x] **E7.3 Admin Chat moderation page (NEW, template)** DONE 2026-11-09 (pages/admin-chat-moderation PASS 9/9): reported messages, mute/block. Gate. BUILT 2026-11-08: /chat-moderation, works 2/2, 21 baselines read.

## E8 — Admin navigation and overview for all of the above

- [x] **E8.1** DONE 2026-11-09 (admin full visual suite 190/190 unchanged + /overview rebaselined after reading it: only the "Waiting on you" row added, 3 clean runs; BUILT 2026-11-08: Marketplace group, overview queue row + GET /api/reports/queue (api 2/2), refund rows link to review; works 3/3; docs/decisions/admin-marketplace-nav.md) The admin sidebar gains the new pages without moving an existing admin baseline (or each moved baseline is read and
      rebaselined deliberately, as in 5C M4); the overview counts open returns, penalties owed, stock reports, reported messages.

- [x] **E8.2 Admin Lockers: camera test + a better layout** (DONE 2026-11-10: pages/admin-lockers PASS 9/9, second gate) (owner 2026-11-10, with a screenshot of /lockers and its slot drawer:
      "Improve the locker page to add a button to test the Cameras also improve the layout and etc"). This lifts /lockers out of
      "admin kept as it is" by the owner's own request (record it in docs/decisions/admin-lockers-revamp.md and the INDEX row).
      1. API first (additive, tested): `POST /api/lockers/:slotId/camera-test` (admin only) takes one frame from the slot's camera
         through the kiosk PC's camera_server (`requestCameraCapture(slotId, cameraIndex)`, cameraIndex = slot.cameraIndex or the
         S-0n -> n-1 default), returns the JPEG (data URL) + cameraIndex + ms, stores NO capture row (a test, not evidence), writes
         an audit row; 503 with reason offline/timeout/camera, 404 unknown slot, 401/403. Optional `POST /api/lockers/camera-test`
         for all six in turn. API test with the fake camera server (as openings.spec does).
      2. References first (rule 1/2a): `design/references/pages/admin-lockers/` with NOTES + gate.json `reuses` (template:
         status-pill, button, modal, state-block, photo-compare, icon, theming/*), plus real references only for what the template
         lacks (a device/camera "test" panel). Capture `review/before-*` of today's page at 390/768/1440 FIRST.
      3. Layout (seen in the owner's screenshot): the drawer is a text box + four same-weight buttons; Lock and Unlock look alike;
         "Unlock (Emergency)" is not marked dangerous and has no confirm; no camera at all. Rebuild: slot cards with status pill,
         current listing, camera state and last-test thumbnail; the drawer as sections (Overview, Camera: "Test camera" +
         the frame + camera index, Recent events, Actions with the emergency unlock as a danger action behind a confirm).
      4. Works spec (test camera: happy with the fake camera, offline 503 shows the reason; emergency unlock needs confirm),
         visual baselines 390/768/1440 every state, gate; the existing admin `/lockers` baseline is re-taken deliberately after
         reading it. Then deploy, and check "Test camera" on the REAL kiosk cameras (needs E10.2's camera_server update first).
      2026-11-10 (session 15): BUILT. API `506ad2d` + `622071c` (camera-test, camera-status, camera assignment audited; owner
      mid-session: "how do i assign? add that to the Locker Settings": the panel's Settings section), page `ca5b7c1` (bank +
      inline panel, works 5/5, 27 baselines read, legacy /lockers baseline frozen and re-taken). First gate FAILED: 1 (NOTES
      heading, fixed), 6 + 7 (my own edits to admin files while it ran hot-reloaded the page; not the page). Second gate PASS 9/9.
      LESSON: never edit a tracked file while a gate runs (step 7 refuses, and a hot reload can fail step 6).
- [x] **E8.3 Admin Users: deactivate / reactivate with a reason + a better layout** (DONE 2026-11-10: pages/admin-users PASS 9/9, pages/shop-auth-login PASS 9/9; + complete deletion) (owner 2026-11-10, with a screenshot of /users
      and its "User detail" drawer: "do the same but add a deactivate account and a reason for deactivation and reactivation").
      Same lift out of "kept as it is" as E8.2 (same decision record). Today the drawer is a text box + "Verify account" + an
      unlabelled "Toggle role"; no deactivation exists (only E3's restrictedUntilReviewAt hold, which still lets the user sign in).
      1. Migration (additive): nullable `User.deactivatedAt`, `deactivationReason`, `deactivatedBy`; table `AccountStatusChange`
         (userId, action DEACTIVATE|REACTIVATE, reason, adminId, createdAt) so every reason, both ways, is kept.
      2. API (tested first): `POST /api/users/admin/:id/deactivate {reason}` and `/reactivate {reason}` (admin only; reason required,
         5-500 chars; an admin cannot deactivate themselves or the last admin); history in GET /api/users/admin/:id (additive).
         Enforcement: login refused for a deactivated account with a clear message; `authenticate` refuses its existing access
         tokens; refresh refused; the kiosk code paths refuse it. Decide and record: open HELD orders / listings on sale / wallet
         balance at deactivation (proposal: allowed, listings come off sale, orders and money stay for admin to settle; owner to
         confirm). API tests: auth, validation, both directions, the token/refresh refusal, the last-admin guard, the audit rows.
      3. Shop: a deactivated user sees why on the sign-in screen (its reason is admin-facing; the user sees a plain notice + how to
         ask for review). Works + visual for that state.
      4. Admin /users: references first (pages/admin-users, reuses the template), `review/before-*`, rebuilt drawer (identity,
         verification, role with an explicit "Make seller / Make buyer", status with Deactivate/Reactivate behind a reason dialog,
         the status history); a "Deactivated" pill and filter in the table. Works + visual 390/768/1440 + gate; the existing
         admin /users baseline re-taken deliberately after reading it.
      2026-11-10 (session 15): owner's policy asked and chosen (listings hidden, open orders finish, wallet frozen and kept) and,
      mid-session, "also add a complete deletion of an account" (asked: erase the person and keep the books; only deactivated,
      wallet 0, nothing open, the email typed; no listing on sale added for safety). Migration `20261110120000_account_deactivation`
      applied to the dev DB (diff vs schema empty); API + enforcement (login, refresh, authenticate, sockets, kiosk codes, browse,
      item page, buying) + delete; account-deactivation.spec 7/7. Shop sign-in notice + ?deactivated=1. Admin /users rebuilt
      (list + panel, reason dialogs, delete dialog), works 5/5, shop sign-in works 6/6; pages/shop-auth-login PASS 9/9.
      pages/admin-users gate 8/9: only step 1 (NOTES named `theming/*` instead of each reused item; fixed). OWED: re-gate.

- [x] **E8.4 Shop My listings: Edit listing** (DONE 2026-11-10: PATCH /api/items/:id, item-edit.spec 5/5; single-unit Add stock; Edit dialog; works 8/8; pages/shop-listings PASS 9/9) (owner 2026-11-10, mid-session: "Also add Edit Listing in the Listing Page in Users so
      that they can add more stock, change price etc"). No edit endpoint exists (only restock and stock count).
      1. API first (additive, tested): `PATCH /api/items/:id` (the seller's own listing): title, description, price, category,
         condition (the create schema's rules); refused once PENDING / SOLD / REMOVED (409) and for another seller's item (403);
         an order already placed keeps the price it was bought at (orders store their amount); audited; the buyer-facing price
         is read through the fee as today. API test: auth, ownership, validation, the open-order and state rules.
      2. Shop /listings (gated page): an "Edit listing" action per listing opening a form built from the sell form's fields
         (template components/form-layout, text-input, select, price), beside the existing Restock / Count; re-gate
         pages/shop-listings (its baselines move: read and re-take deliberately). Works: edit price and title, the item page shows
         them; add stock through Restock from the same place.

## E11 — Audit: missing parts of existing features, and documented features never built (owner 2026-11-10)

**Owner, 2026-11-10 (session 15):** "Refunds dont actually show why. Admin dont see Evidences Shown etc. Improve upon the pages and
features that we already have, think critically, find missing parts of features or missing entirely and implement them also",
then "Also Photos and Videos also. Check the docs again for features not implemented and phase it for implementation".

Found by reading the code and the docs (session 15), not assumed. Each item follows the usual rules: API tested first (happy, auth,
validation, the invariant), additive migrations, references / template reuse (rule 2a), works + visual + gate, deploy per batch.
Order = what the owner named first, then money and trust, then whole missing pages.

### Batch A — evidence and reasons (what the owner named)

- [x] **E11.1 Refund reason + evidence photos AND videos.** (DONE 2026-11-10: API 03d4acb, UI 7e83826; admin-refund-id, shop-refunds-new, shop-history PASS 9/9) FOUND: `POST /api/refunds` requires `reason` (10-500) but the refund
      row has no column: the reason lives only in an audit-log row, so no page shows it, while the shop form promises "An admin
      reads this". Fix: `refunds.reason`, `refunds.reasonKind` (not as described / damaged / wrong item / missing parts / changed
      my mind / other), backfilled from the audit rows; `refund_evidence` (photos jpg/png/webp and videos mp4/webm, up to 3 files,
      buyer only, while REQUESTED/PROCESSING) via `POST /api/refunds/:id/evidence`. Shown: admin /refunds row (kind + excerpt) and
      the Return review ("What the buyer says" + photos/videos beside the drop-off and return photos); the seller on the sale;
      the buyer on the purchase. Shop refund form: reason kind + up to 3 photos/videos.
- [x] **E11.2 Decision reasons reach the user.** (DONE 2026-11-10: 2ea4db9 + 7e83826; decision-reasons 2/2; shop-wallet, shop-history PASS 9/9) FOUND: the admin deny dialog says "The buyer sees your reason" but the shop history
      shows it only for "not returned in time"; a cashout denial and a top-up rejection never tell the user why (notes stored,
      notification silent, wallet row silent). Fix: refund decision note on the purchase; cashout denial and top-up rejection
      reasons in the notification and on the wallet row.
- [x] **E11.3 Listing photos (at least 3) + optional video** (DONE 2026-11-10 session 16: API fc98890, listing-media.spec 5/5, full API audit; components/media-gallery, pages/shop-sell, pages/shop-item-id, pages/kiosk-buy-item-id PASS 9/9; admin's every-photo view comes with E11.4) (owner 2026-11-07, `docs/decisions/listing-photos-video.md`, PLANNED and
      never started): `Item.imageUrls`, `Item.videoUrl`; sell form multi-photo + video; the item page gallery (new
      components/media-gallery, references first); kiosk item page; admin sees all photos and the video when approving.
- [x] **E11.4 Admin listing review with evidence + reject with a reason** (DONE 2026-11-10 session 16: API 81cd758, listing-review.spec 3/3; pages/admin-listing-id, pages/shop-listings, components/notification-item PASS 9/9; admin suite 248/248) (INDEX admin listing-id): admin approves today from a table
      row with no photo, description or condition. NEW /listings/[id]: photos/video, description, condition, price, the seller,
      the drop-off capture and its comparison; approve; reject/remove with a reason the seller sees (new endpoint).
- [x] **E11.5 Account verification with evidence** (DONE 2026-11-11 session 17: API cb8809c, verification.spec 5/5; UI 781ff40:
      shop /profile card, NEW admin /verification "Student IDs", overview tile; works 8/8 + 2/2; pages/shop-profile and
      pages/admin-verification PASS 9/9; API audit 406/406; DEPLOYED 4669d18, verified live) (from EngiRent: ID photo + staff queue): today "Verify account" has nothing to
      look at. The student uploads a student-ID photo on their profile; admin /users shows it in Verification; verify or refuse
      with a reason the student sees.
- [x] **E11.6 Penalty evidence** (DONE 2026-11-10: penalty-evidence.spec 1/1, works 3/3; admin-penalties, shop-penalties PASS 9/9): penalties carry orderId / itemId / openingId but neither admin /penalties nor shop My penalties
      shows them. Link the order, the item and the opening's recording on both.
- [x] **E8.4 Edit listing** (owner 2026-11-10; DONE: see E8.4 under E8, gated 2026-11-10).

### Batch B — whole pages documented and never built (INDEX "NEW" rows)

- [ ] **E11.7 Admin** /orders + /orders/[id] (every order, filters, events, complete), /users/[id] (covered by the /users panel:
      close the INDEX row or add a full page), /lockers/[slotId] (covered by the /lockers panel: same), /alerts (attendant calls
      from the kiosk, new table + endpoints + WS), /analytics/sales, /commissions, /refunds, /payouts (endpoints exist, no client).
      **Plan (session 17, measured):** existing API: `GET /api/orders/admin/all`, `GET /api/orders/:id`, `POST /api/orders/:id/complete`
      (admin), `GET /api/reports/{sales,commissions,refunds,payouts}` (admin, no client). Order, each a NEW admin page from the
      template (rule 2a), API test first for anything new, works + baselines 390/768/1440 + gate:
      E11.7a /orders (list: status/date filters, search by buyer/seller/item, the existing endpoint; read its query params first).
      FIRST: `GET /api/orders/admin/all` (orderService.getAllOrders) uses `include` with no `select`, so every order scalar, the
      buyer's `personalCode` included, reaches the admin client; qa/tests/api-audit/personal-code-exposure.spec.ts does not cover
      it. It is an existing contract (CLAUDE.md §2: no field removed) and admins can already unlock any locker, so it is no escalation;
      but the new pages must never show it: the works spec asserts the code is nowhere in the rendered /orders and /orders/[id];
      E11.7b /orders/[id] (buyer, seller, item, slot, hold end, money lines, refund link, complete) with a NEW additive
      `GET /api/orders/admin/:id/detail` that adds the order's audit events as a timeline (never the pickup code: assert it);
      E11.7c-f /analytics/sales, /commissions, /refunds, /payouts on the existing endpoints (shadcn Charts = Recharts only, CLAUDE.md
      §2; load the dataviz skill before the first chart); E11.7g /alerts with E11.13's kiosk "call an attendant" (new table
      `attendant_calls` + POST from the kiosk with its device secret + admin list/resolve + a WS push), built with E11.13 so it can be
      proven end to end; E11.7h close the INDEX rows /users/[id] and /lockers/[slotId] as covered by the gated panels (record why).
- [ ] **E11.8 Shop** /saved (wishlist), /history/[id] (order detail + timeline + pickup code), /refunds/[id] (refund tracker with the
      evidence), /listings/[id] (own listing: code, slot, plan expiry, edit, withdraw), /seller/[id] (profile + reviews),
      /notifications (full page; preferences, mark all read: from EngiRent), /auth/forgot + /auth/reset (password reset, new
      table), /help (how it works, fees, refund policy, FAQ).
- [ ] **E11.9 Account settings** (from EngiRent): change password, delete my own account (password + the E8.3 deletion rules), a
      saved GCash payout destination for cashouts.
- [ ] **E11.10 Feedback / report a problem** (from EngiRent): users send feedback or a problem with an optional photo; admin queue
      to read and close it.
- [ ] **E11.11 Review moderation**: admin can hide an abusive review with a reason (EngiRent: delete review).
- [ ] **E11.12 System health panel** (EngiRent's self-test): API, DB, camera service, locker board, cron last runs, disk, in one
      admin page.

### Batch C — kiosk (E10.1 remainder, INDEX kiosk rows)

- [ ] **E11.13 Kiosk** sell-slot, sell-place, return, error, not-found, help + call an attendant (feeds E11.7 /alerts),
      out-of-service screen, my-orders and my-listings after login (open without typing the code), plus the E2/E4/E5 kiosk sides.

### Batch D — user journeys walked end to end (owner 2026-11-11 on the open choices: "the rest is for your recommendation": pickup
deadline 48 h from purchase, inspection window 24 h from pickup, uncollected rental items cleared after 7 days, seller-rates-buyer
NOT built (E11.20 dropped: a no-show already counts through REPEAT_NO_SHOW), email needs SMTP credentials when the owner has them) (owner 2026-11-11: "how does a seller report the buyer for problems such as he took
multiple items ... check for missing features, be concrete, follow how a user might do it and how the admin or the other users
respond"). Each gap was found in the code (session 18), not from docs. API test first for anything new, then the pages.

- [x] **E11.14 Tell people what happened to them** (DONE 2026-11-12: penaltyService.issue/waive and stockService.resolve call notify(); penalty-notifications.spec 4/4; the enum, migration and glyphs were already in) (CRITICAL, small): `penaltyService.issue/waive/pay` and `stockService.resolve` only
      `broadcastToAdmins`; the person charged gets NO notification (there is no PENALTY notification kind) and the seller who
      reported a shortfall is never told the outcome. Add NotificationKind `PENALTY_ISSUED`, `PENALTY_DECIDED` (waived/paid),
      `STOCK_REPORT_DECIDED` (seller: "resolved, N unit(s) charged to the person who opened it" or "resolved, nobody charged",
      never who) through the existing notify(); shop notification-item glyphs; additive migration (enum values).
- [x] **E11.15 Pickup-based order clock** (DONE 2026-11-12: API `5fda4db`, shop /history `21ecc6b` ("Pick up by", "Picked up" pill, "Report a problem by", All good), pages/shop-history PASS 9/9, hold release hardened `06caeebb`, DEPLOYED `4ab2109f`) (CRITICAL, money; decision record first, owner sets the hours). Measured: a pickup never
      changes the order; `releaseExpiredHolds` completes EVERY HELD order 24 h after PURCHASE and pays the seller; refunds are allowed
      only while HELD, so a buyer who picks up at hour 23 has 1 hour to inspect; a buyer who never came has paid, the code stops
      working (verifyPersonalCode matches only HELD/REFUND_REQUESTED) and the item sits in a locker marked SOLD. How others do it:
      the inspection clock starts at delivery/pickup and the seller is paid only after it (Shopee PH ~3 days after receipt, paid on
      "Order Received" or at the end; Mercari 3 days after delivery; Vinted's report window after delivery); locker operators remind
      before the pickup deadline and return + refund after it (InPost UK 3 days + a reminder 24 h before; USPS 5 days + 2 reminder
      emails; Amazon Locker 3 days then auto-return and refund). Build: additive nullable `orders.pickedUpAt`, set by the first
      BUYER opening that unlocked; pickup deadline (default 48 h from purchase) with a reminder 24 h and 2 h before; not collected
      by then: order NOT auto-completed but marked for "not collected" (admin: extend once / refund the buyer in full and hand the
      item back to the seller's listing / complete), buyer and seller notified; collected: an inspection window from pickedUpAt
      (default 24 h, refund request allowed until its end), then auto-complete pays the seller; optional buyer "All good" ends the
      window early (Shopee's Order Received). REPEAT_NO_SHOW (E11.21) counts the not-collected orders.
- [~] **E11.16 (API `c5512e80` problem-reports.spec 6/6; owed: admin /reports page, shop report buttons, gate) Report a problem with an order, both sides**: today a seller's only tool is the stock COUNT (stocked listings only,
      My listings) and chat reports cover messages only. Add "Report a problem" on an order for the buyer (/history/[id]) and the
      seller (My sales): reason (took more than paid / wrong or damaged item left / locker left open / did not show / other) + text
      + optional photos; one open report per order per side; admin queue (/reports, the overview "Waiting on you" row) shows the
      order, both parties, the locker's openings and recordings around it, and acts: penalty (existing E3 kinds), refund, dismiss
      with a reason; both sides notified of the outcome (E11.14). The stock shortfall report links to it instead of standing alone.
- [~] **E11.17 (API 29789d46 disputes spec; owed: shop Dispute button, admin /penalties display, gate) Contest a penalty**: the charged user can only "ask for a review" once on hold. Add "Dispute" on each OPEN penalty
      (text, once), shown to the admin on /penalties beside its evidence; the admin upholds or waives with a reason; notified.
- [~] **E11.18 (API `c5512e80` (same queue as E11.16); owed: shop report buttons, admin page, gate) Report a listing / a user** (not a chat message): prohibited or fake listing, a seller who never drops off, abuse
      outside chat; admin queue with hide-listing / deactivate (E8.3) / dismiss; reporter notified of the outcome. Folds into the
      same admin reports queue as E11.16.
- [~] **E11.19 Buyer cancels before pickup** (API `b84e874` + shop button `684be2e`, money-returns 8/8, works 8/8; owed: pages/shop-history gate, deploy) (OWNER 2026-11-11: "buyer cancel should be free and return money also"): no cancel
      endpoint exists; a buyer who changes their mind before opening the locker must go through a refund. Allow cancel while HELD
      and no BUYER opening yet: FREE, the full amount paid back to the wallet (one ledger row, audited), stock/listing back on
      sale, seller notified, order CANCELLED.
- [-] **E11.20 Seller rates the buyer** (dropped on the owner's 'your recommendation', 2026-11-11) (no-shows, rude, damaged on return): reviews are buyer-to-seller only. Optional, owner to
      confirm; if yes, a buyer reputation shown to sellers only.

- [x] **E11.21 The system penalties the record promised** (DONE 2026-11-12: systemPenaltyService + hourly cron + `items.activatedAt` migration 20261112100000, system-penalties.spec 4/4, full API audit green; listings approved before the column are never charged) (E3.1 list, never hooked): `NO_DROP_OFF` (an approved listing not dropped
      off within 48 h: hourly job, the listing comes off sale, ₱20), `UNCOLLECTED_ITEM` (₱10/day capped ₱100 while a seller's item
      stays in a locker whose rental ended: daily job, needs E11.22's "awaiting collection" state to know), `REPEAT_NO_SHOW` (3 not
      collected in 30 days: restriction until review; needs E11.15's pickedUpAt). Each with its notification (E11.14), API-tested.
- [~] **E11.22 A rental that ends with the item still inside** (session 19: built `95c7d36` `726329cf` `deab0fa6`, collection.spec 8/8, API audit 431/431, pages/shop-listings, admin-lockers, kiosk-sell-code PASS 9/9, DEPLOYED `4ab2109f` 2026-11-12; also fixed: a seller's own removal and the stranded release freed a locker with the item inside; OWED: a real collect on the locker hardware (the kiosk PC was offline 2026-11-12)) (physical, CRITICAL): the hourly job sets an unsold listing REMOVED and
      the locker **EMPTY** with the seller's item still in it, so the next seller can be given an occupied locker and the first
      seller's code no longer opens it. How consignment shops do it: a fixed pickup window after the term (5 to 14 days, often
      counted from the notice), then the item is donated or becomes the shop's, sometimes with a storage fee. Build: reminders 3
      days and 1 day before a rental ends (renew or collect); at the end the locker becomes "awaiting collection" (never offered to
      another seller), the seller's code still opens it for a COLLECT opening, UNCOLLECTED_ITEM accrues; after N days (owner: e.g.
      7) an admin empties it to the counter (an opening with a reason) and the item is held/donated per the owner's rule.
- [~] **E11.23 (API 29789d46; owed: My sales answer UI, admin /refunds display, gate) Seller answers a refund request**: the seller is notified (REFUND_REQUESTED) but cannot respond; the admin decides
      blind to the seller's side. How Shopee does it: the seller has 2 days to accept, contest, or offer a partial refund; silence
      approves. Build (admin stays the final decision): on My sales the seller can accept (refund goes ahead without waiting) or
      contest with a note + photos within 48 h; both shown on admin /refunds/[id]; no answer = the admin decides as today.
- [!] **E11.24 Reach students outside the site** (BLOCKED: SMTP credentials from the owner): every notification is in-app only, so a pickup reminder or a rental ending reaches
      nobody who is not looking. Email (the university address they registered with) for: ready to pick up, pickup/rental
      reminders, not collected, refund decided, penalty issued. Needs SMTP credentials from the owner (CLAUDE.md §7.1); a
      per-kind opt-out on the notifications page (E11.8).
- [~] **E11.25 (API small-gaps.spec 3/3 (withdraw top-up, withdraw cashout, review reply); owed: buttons, expiry of stale requests) Small process gaps**: a user cannot withdraw a pending top-up request or a pending cashout request (both wait for an
      admin forever); stale requests never expire; a buyer cannot reply to a review / a seller cannot reply to one (Mercari lets
      both rate and reply). Each a small additive route + its button.

## E9 — Full test pass

- [x] **E9.1** DONE 2026-11-10: API audit 363/363 (362 + cors 5/5 after allowing localhost origins on the dev API); works shop
      350/350, admin 27/27, kiosk 90/90 (stale rule-2a and race specs fixed, no app code changed); visual shop 674/674, admin
      191/191 (/overview rebaselined after reading), kiosk 82/82; tsc x5 clean; next build x3 + API build OK. Live DB backed up
      (unithrift_2026-11-10_0123.sql, 21 tables, mirrored to D:), deployed 13206698 -> 960a2192, 8 migrations applied (12 total),
      4 subscriptions backfilled ACTIVE, health 200, public shop/admin 200, new E6/E7 routes answer 401 (live, auth-gated).
      API audit, works (shop, admin, kiosk), visual (all three), typecheck, `next build` x3; deploy per the standing
      go-ahead (backup first, migrations through the deploy).

## E10 — Kiosk (after the above, owner's order)

- [ ] **E10.1** Kiosk /return switched and gated (screen already written), then the rest of the kiosk pages in INDEX order, plus the
      kiosk sides of E2 (reuse a locker at drop-off), E4 (recording notice), E5 (seller restock/count, buy a quantity).
- [ ] **E10.2** Hardware owed list on the kiosk PC: bridge fix df3e968, camera_manager.py, enable-display-camera.ps1, real drop-off +
      2026-11-11 (session 18): camera_server rebuilt (cameras by USB port, MSMF, recordings yield, uploads retried), deployed
      01:02 + 01:55; owner's live "Test every camera" 01:47-01:48: all six lockers captured. Still owed: a recording seen on /openings
      end to end after the deploy.
      return photos, a real recording.
      2026-11-10 (session 15): DONE on the kiosk PC: backups `C:\UniThrift\backups\20261110-0144\{bridge,camera_server}` (source +
      .env, no venv); deployed the repo's unithrift_bridge.py (df3e968 mutex) and camera_server main/camera_manager/recorder/config
      (SHA-256 read back = repo); tasks restarted by name; bridge found the board on COM5 and reconnected (heartbeat advanced
      01:44:30 -> 01:45:16), camera server "Detected 6 camera(s)" and reconnected to the live API. Real captures through the
      deployed CameraManager: all six cameras OK (~2.5 s each, frames looked at: six locker interiors, S-02 holds an item); a real
      10 s recording through recorder.py on camera 5: 99 frames, 640x480 10 fps WebM, decodes. FOUND: every live slot has
      cameraIndex null, so recordOpening marked every live opening UNAVAILABLE; fixed in `1b309a0` (default S-0n -> n-1, one rule
      in utils/slotCamera.ts, openings.spec 5/5). STILL OWED: the live end-to-end recording (unlock an empty slot on live ->
      RECORD_SLOT -> clip uploaded) after `1b309a0` is deployed (with E8.2's batch); real drop-off + return photos through kiosk
      codes (E10.1); enable-display-camera.ps1 NOT run on purpose: a browser preview holding a camera open may block the camera
      server's captures of that slot (exclusive DirectShow access); decide in E10.1 with the kiosk pages. Noise: OpenCV's DSHOW/MSMF
      probe warnings still print at camera-server start (the setLogLevel call does not take in this build); harmless.
