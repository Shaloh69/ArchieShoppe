# pages/admin-chat-moderation

NEW /chat-moderation: reported chat messages, the conversation around each, remove or dismiss, mute and unmute the sender
(Phase 5E E7.3; docs/decisions/listing-chat.md).

Status: a NEW admin page built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own.

## What the real app has

- `GET /api/chat/admin/reports?status=open|done` → reported messages with the sender (and `chatMutedUntil`), the reporter, the
  reason and the listing; `GET /api/chat/admin/threads/:id` (the whole conversation, removed bodies included, for admins only);
  `POST …/messages/:id/hide` (once, live `CHAT_HIDDEN` to both parties), `POST …/messages/:id/dismiss` (once),
  `POST …/users/:id/mute {hours 1-720}`, `POST …/users/:id/unmute`. API-tested in chat.spec.ts (7/7).

## What we take

- `pages/admin-stock` (gated): head, the SegmentedControl filter (To review / Done, `components/tabs-segmented`), raised rows
  with a plate at the left (here the sender's initials, caution while open), the state pill at the right, actions under the
  text, the quiet inset (the stock page's openings list) for the conversation around a report.
- `components/modal` (ConfirmDialog to remove, dismiss and unmute; FormDialog to mute), `elements/checkbox-radio-switch`
  (RadioGroup: 1 day, 3 days, 1 week, 30 days), `elements/button` (danger for Remove), `components/state-block`,
  `loading/skeletons`, `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`.

## What we deliberately do not take

- Editing a message: an admin removes it or leaves it; changing someone's words is not moderation.
- A custom mute length: four choices cover a day to the API's 30-day limit.

## Our states to design

- To review (one sender muted), the conversation open with the reported message marked, Done (removed, dismissed), empty,
  loading, failed, the remove/dismiss/unmute confirmations, the mute dialog.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/admin/pages-chat-moderation.works.spec.ts` (real API and DB): two real reports are listed with their reasons and
the conversation (3 messages, the reported one marked); Remove sets `hiddenAt` and the buyer's next read has no body; Dismiss sets
`reportDismissedAt` and keeps the message; both show under Done; Mute sets `chatMutedUntil` about 24 h ahead and the API refuses
the sender (403); Unmute clears it; without an admin session the page sends to log in.

## Reference comparison

Read 2026-11-08 (baselines at 390/768/1440) against pages/admin-stock: the same head and SegmentedControl filter, raised rows with a
plate at the left (the sender's initials, caution while open, quiet when done), the state pill at the right, actions under the
text, the conversation in the stock page's quiet inset with the reported message marked in caution. The quote of the reported
message is a bar-quote in the critical tint so it reads as the subject of the row. Mute is the template FormDialog with a
RadioGroup; remove, dismiss and unmute are ConfirmDialogs (remove in danger).
