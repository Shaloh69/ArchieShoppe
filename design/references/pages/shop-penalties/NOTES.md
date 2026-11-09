# pages/shop-penalties

NEW /penalties: My penalties, what the user owes for broken rules, why, and the hold on the account (Phase 5E E3.3;
docs/decisions/penalties-and-manual-payments.md). With it, a banner under the nav on every shop page while the user owes
anything or is on hold.

Status: a NEW shop page built from the gated template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
It is drawn like My lockers (pages/shop-lockers) and My listings.

## What the real app has

- `GET /api/penalties/mine` → `{penalties, owed, restricted, restrictedSince, reviewRequestedAt}`; `POST /api/penalties/:id/pay`
  (from the wallet, once; 400 when the wallet is short, 409 when it is no longer owed); `POST /api/penalties/review-request`.
- A held account gets 403 "Your account is on hold until an admin reviews it" when it tries to buy, list or rent a locker.

## What we take

- `pages/shop-lockers` (gated): the head with a one-line purpose, the three-number stat strip (owed, open penalties, paid so far),
  raised rows with a square plate at the left (the amount, caution while owed), actions under the row's text, past items under
  their own heading, the state blocks and skeleton.
- `components/connection-banner` (gated): the banner's shape for "on hold" / "you owe": a full-width strip under the nav with an
  icon, one sentence and a link, toned caution (the palette's caution steps), on every shop page while it applies.
- `elements/status-pill` (penalty kind), `elements/button`, `elements/price`, `components/modal` (ConfirmDialog to pay with the
  amount and the wallet after paying), `components/toast`, `components/nav`, `components/state-block`, `loading/skeletons`,
  `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`, `theming/iconography`.

## What we deliberately do not take

- Any wording that blames: the reason is the admin's sentence, quoted; the page says what happens next and how to pay.
- Paying by GCash proof here: that is E6 (the same QR flow as a top-up); until then the page says to top up and pay from the
  wallet.

## Our states to design

- Signed out, loading, failed, nothing owed (empty), owed (one or more), on hold (not asked / asked for a review), paid and waived
  history, the pay dialog (enough / not enough in the wallet), the banner (owed, on hold).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/shop/pages-penalties.works.spec.ts` (real API and DB): a penalty an admin issued is listed with its amount and
reason; Pay takes it from the wallet once (the DB row PAID, one PENALTY entry, the balance down); a short wallet is refused with
nothing moved; a held user sees the banner and the hold block, asks for a review (recorded in the DB), and buying is refused with
the hold message; signed out shows the log-in block.

## Reference comparison

Read 2026-11-08 (24 baselines at 390/768/1440) against pages/shop-lockers (the gated sibling it reuses) and
components/connection-banner: the same head, stat strip (owed / to pay / paid so far) and raised rows with a plate at the left
(the amount, caution while owed), past items under their own heading; the banner under the nav is connection-banner's band in
its caution tone (glyph tile, bold line, a sentence and a "See why" link), and the in-page hold block uses the same caution-2
ground (measured: rgb(255, 246, 240) for both). The banner renders only while the user owes something or is on hold, so every
other shop page's baselines are unchanged (the gate's full shop suite checks it).

## Phase 5E E11.6 (2026-11-10): what a penalty is about

Under the reason, the item and when the locker was opened ("an admin reviewed its recording" when there is one). The clip itself
is never shown here: recordings are for admins and that locker's seller only. No baseline moved (fixtures carry no evidence).
