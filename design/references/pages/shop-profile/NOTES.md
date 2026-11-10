# pages/shop-profile

/profile

Status: built from references already on disk (owner, 2026-11-05: "use whatever Reference we already have"): `pages/shop-home/`
(ref-01 Carousell: a profile header with photo, name and member-since, numbers under it; ref-02 Depop: a profile with one edit
action) plus the gated template items in gate.json `reuses` (avatar, form-layout, text-input, modal, state-block, skeletons).
No separate references.

## What the real app has

- Today (`review/before-*.png`): a gradient card with an avatar, three stat boxes, an edit modal, an upgrade modal, a logout button.
- API: `GET /api/auth/me`, `PATCH /api/users/me` (name, new password), `POST /api/users/me/avatar`, `PATCH /api/users/me/role`
  (buyer to seller), `GET /api/orders/my/purchases` and `GET /api/items/my/listings` (counts), logout.

## What we take

- Carousell: identity first (photo, name, member since), numbers that link to where they come from. Depop: one clear edit area.
- `pages/shop-home`: the page frame (the new shop nav, the paper background, the section rhythm).
- `elements/avatar`: the student avatar.
- `components/form-layout`: the form column, labels, hints and the error summary.
- `elements/text-input`: every text field, with its inline error.
- `components/modal`: the confirm dialogs.
- `components/state-block`: the empty, error and not-found states.
- `loading/skeletons`: the skeleton while the first data loads.

## What we deliberately do not take

- followers, bio, social links, ratings given (not in the data).

## Our states to design
Loading (skeleton); signed out (log-in gate); buyer (with the seller offer); seller (with a listings count); saving (busy button);
field errors (summary with links); API refusal in the form; photo uploading; confirm dialog for becoming a seller.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-profile.works.spec.ts` 7/7 against the real API and DB: the log-in gate; the page shows the API's
account; a new name is saved (DB row) and shown; a short password is refused with nothing sent and a valid one changes the real
login; a photo upload sets `avatarUrl`; a buyer becomes a seller (role in the DB) and the offer goes away; Log out ends the session.

**Phase 5E E11.5 (2026-11-10), the student verification card** (`components/shop-profile/verify-section.tsx`,
docs/decisions/account-verification.md): a raised card in this page's own look (as "Sell your own things"), between the numbers and
the form, its state shown by the template's status tones on a 4px left edge: not sent ("Send a photo of your ID"), waiting
(caution), refused (critical: the admin's reason quoted, "Send a new photo"), verified (positive, with the date). The page's
`data-profile-ready` now also waits for `GET /api/verification/mine`. Copy never claims buyers see a badge (they do not). Works 8th
test: a non-image is refused on the page with nothing sent; a PNG makes a PENDING row; an admin's refusal shows its reason; sent
again and approved, the card says verified and `isVerified` is true. Visual: the buyer/seller captures now show the verified card
(frozen), plus `shop-profile-verify-{none,pending,refused}`.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from a gradient hero with modals for every edit to an identity header, linked numbers, one in-place form for
  name and password, and the seller offer as its own section; no modal except the seller confirmation.
- New content: member since, role in words, the wallet balance, purchases and listings counts as links to their pages, a
  password rule shown before sending, and the seller switch explained (it uses a locker rental paid from the wallet).
- Evidence: `review/before-after-<viewport>.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-06, `review/before-after-*.png`, `current-*.png` and the signed-in baselines read): follows the shop-home refs'
intent. compare runs signed out (the new log-in gate). Signed in: an identity card (avatar, name, email, role and member-since,
Change photo), number tiles (wallet, purchases, and listings for a seller), the details form on the gated form-layout, a
"Sell your own things" card that turns a buyer into a seller, and Log out set apart. Route switched 2026-11-06
(`app/(rebuilt)/profile`); old `shop-visual` "profile" entry re-baselined with a frozen wallet and purchase count.
