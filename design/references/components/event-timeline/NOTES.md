# components/event-timeline

Order / locker event history (admin)

Status: built from the gated template item in gate.json `reuses` (owner ruling 2026-11-04, one overall template; CLAUDE.md §1
rule 2a); no reference images of its own. `components/order-timeline` carries the checked references (Dtail Tracking History,
MOJ Timeline).

## What the real app has

- `GET /api/refunds/:id/review` → `events [{event, actor, at}]` (order_events, oldest first): ORDER_CREATED, ITEM_RETURNED
  (actor KIOSK), RETURN_EXPIRED (SYSTEM), ORDER_COMPLETED, HOLD_EXPIRED_AUTO_COMPLETE; plus the refund's `requestedAt`,
  `processedAt`, `status`, `adminNotes` and `returnDeadline`. The actor is a user id, KIOSK or SYSTEM.

## What we take

- `components/order-timeline`: the whole look, unchanged (its `order-timeline.css`, ported with the other template components):
  a vertical line with a mark per step, a bold title with who did it, the date and time, one sentence; the step still to come
  drawn faded; tones done / next / caution / critical. What changes is only the wording, for an admin: "by the buyer", "by the
  kiosk", "automatically", "by an admin", and the step to come is the return deadline ("Return due by …") while the refund waits
  for the item.
- `elements/status-pill` is not repeated inside steps; `theming/iconography` and `sprites/icon-set` give each step its icon
  (paid: wallet, refund asked: refund, returned: locker, expired and due: hold, decided: success / error).
- `theming/palette` (the done / next / caution / critical tones), `theming/typography` (title, by-line, date, sentence),
  `theming/spacing-radius-shadow` (the step rhythm and the mark's ring), all through order-timeline.css unchanged.

## What we deliberately do not take

- The shop timeline's buyer/seller wording and its "Pick up before" step (the admin page is about the return, not the pickup).
- Event names as raw enum text: every event is worded; an unknown event shows its name in sentence case rather than vanishing.

## Our states to design

- Waiting for the return (deadline step faded), returned (ITEM_RETURNED, photo or not), expired (RETURN_EXPIRED, caution),
  approved / part-approved (positive), denied by an admin with the reason (critical), an unknown event, loading.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Harness `/harness/components/event-timeline` draws every state from fixtures; on the page (pages/admin-refund-id) the steps
  come from the real API: a fresh refund shows Paid, Refund asked and the faded deadline; a kiosk return adds "Returned at the
  kiosk"; a decision adds the decided step with its reason.

## Reference comparison

Read 2026-11-08 against `components/order-timeline` (its gated captures and references): the same line, marks, title-by-date-
sentence rhythm and faded step to come; the tones map the same way (expired caution, denied critical). What differs is only the
wording and the steps (refund asked, returned at the kiosk, return due, window closed, decided, sale settled) and newest last,
which order-timeline also uses. No reference image of its own (gate.json reuses).
