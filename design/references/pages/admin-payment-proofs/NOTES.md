# pages/admin-payment-proofs

NEW /payment-proofs: the GCash proofs payers send for a top-up or a penalty, and the platform's GCash QR (Phase 5E E6.3;
docs/decisions/gcash-qr-and-proofs.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.
Admin's shell around it is its existing look, unchanged. The existing /top-ups queue is untouched (its baselines do not move);
a waiting proof is also settled when an admin approves or rejects there (server side, same transaction).

## What the real app has

- `GET /api/payments/proofs?status&kind` → proofs with their user and what they pay (`topUp` with its reference, or `penalty`
  with its kind and reason), and `counts`. `POST /api/payments/proofs/:id/accept`, `/reject {reason}`.
- `GET /api/payments/options` (the QR url, account name and number), `PUT /api/payments/options` (multipart `qr`,
  `accountName`, `accountNumber`). API-tested in qa/tests/api-audit/payment-proofs.spec.ts.

## What we take

- `pages/admin-stock` and `pages/admin-penalties` (gated): the head, the SegmentedControl filters (status, then kind), the raised
  rows with a plate at the left. Here the plate IS the receipt screenshot (a link to it full size), ringed caution while it
  waits, like the stock plate while a report is open; the facts row (amount, GCash reference, sent) under the title.
- The caution tag of `pages/admin-stock` (`stock-state`) for the duplicate-reference warning.
- `elements/status-pill` (new `proof` kind: To check / Accepted / Rejected), `components/modal` (ConfirmDialog to accept, with
  what accepting does and what to check first; FormDialog to reject with a required reason, and to change the QR with a file field
  and two text fields), `elements/text-input`, `elements/button`, `elements/price`, `components/state-block`, `loading/skeletons`,
  `theming/palette` (the caution ring and tag), `theming/typography`, `theming/spacing-radius-shadow` (the raised card rhythm).
- The QR card is a raised card in the same row rhythm (an 8rem square plate holding the QR), first on the page: it is what payers
  scan, and what an admin sets up once.

## What we deliberately do not take

- No inline enlarging viewer: the screenshot opens full size in a new tab (the admin compares it with the GCash app beside it).
- No OCR or automatic match against GCash: the admin decides (the duplicate flag only warns).

## Our states to design

- To check (with a duplicate-reference warning, a top-up and a penalty), accepted, rejected (with the reason), filtered to
  penalties, empty, loading, failed, no QR yet, the accept dialog, the reject dialog with its error, the QR dialog with its error.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-payment-proofs.works.spec.ts` (real API and DB): a payer's top-up proof is listed; reject needs a
reason, then the proof is REJECTED in the DB with that reason and the top-up still pending; the payer resubmits; Accept credits the
wallet once (the TOP_UP row, the balance); a penalty proof accepted marks the penalty PAID via GCASH; the QR dialog uploads a QR
and the options in the DB carry it; non-admins never reach the page.

## Reference comparison

Read 2026-11-08 (66 baselines at 390/768/1440 with their reduced-motion twins) against pages/admin-stock and
pages/admin-penalties: the same head, filters and raised rows; the plate is the receipt screenshot (portrait, cropped from the
top where the amount and reference are) ringed caution while it waits; the facts row reads amount, reference, sent at a glance;
the duplicate warning uses the stock page's caution tag. The QR card is a raised card first on the page with the QR in an 8rem
square plate; the dialogs are the template's ConfirmDialog (what accepting does and what to check) and FormDialog (the reason,
or the QR file + name + number, each with its error). Deliberately different: two stacked filters (status, then kind) where the
other pages have one. Admin's shell unchanged around it.
