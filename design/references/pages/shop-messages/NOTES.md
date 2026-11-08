# pages/shop-messages

NEW /messages: Messages, the conversations between buyers and sellers about listings (Phase 5E E7.2;
docs/decisions/listing-chat.md). Also "Message seller" on the item page and the nav's Messages entry with its unread count.

Status: a NEW shop page built from the gated template (owner 2026-11-04 one overall template; CLAUDE.md §1 rule 2a), gate.json
`reuses`; no reference images of its own. Its one new piece, the conversation itself, is `components/chat-thread` (references of
its own: Jetchat, Chatwoot).

## What the real app has

- `GET /api/chat/threads` (each with the listing, the other person, my role, the last message, my unread count, blocks),
  `GET /api/chat/threads/:id/messages` (marks it read), `POST …/messages` (409 `LOOKS_LIKE_CODE`, 403 blocked or muted, 429),
  `POST /api/chat/threads {itemId}` (get or create, one per listing and buyer), `POST /api/chat/messages/:id/report`,
  `POST/DELETE /api/chat/blocks`, `GET /api/chat/unread` → `{unread, threads}` (`threads` added for this page, additive, tested
  in chat.spec.ts), `/ws/chat` live delivery.

## What we take

- `components/chat-thread` (gated first): ChatRow for the list, ChatListing above the conversation, ChatMessages, ChatComposer
  with the code warning, ReportDialog; its ref-02 (Chatwoot) two panes, the list beside the conversation from 768 px, one pane
  at a time on a phone with a way back.
- `pages/shop-lockers` (gated): the page's head (title, one-line purpose, a quiet summary at the right), the raised surface, the
  state blocks and skeleton in the same places.
- `elements/avatar` (the other person in the conversation head), `elements/chip-badge` (CountBadge, unread), `elements/button`
  (Block, Unblock), `components/modal` (ConfirmDialog for blocking), `components/toast` (reported, blocked, unblocked),
  `components/state-block` (signed out, empty, failed, a conversation that could not be opened), `components/nav` (the
  Messages icon with its count, the same badge as the saved heart), `loading/skeletons`, `theming/palette`,
  `theming/typography`, `theming/spacing-radius-shadow`, `theming/iconography` (two new meanings: `chat`, `report`).

## What we deliberately do not take

- A tab in the phone's bottom bar: a seller already has five (the nav's own limit); Messages sits in the top bar beside the heart.
- The Messages entry for an account with no conversation: it appears once there is one (GET /api/chat/unread `threads`), so it
  is not an empty promise, and conversations start where the question is, on the item ("Message seller"). A seller's first
  message also arrives as a notification that links here.
- Typing indicators, read ticks, photos (the decision record's "not done, deliberately").

## Our states to design

- Signed out, loading, failed, empty (no conversation), the list with nothing open (wide: "Choose a conversation"), a
  conversation open (wide: two panes; phone: the conversation alone, head hidden, back arrow), a conversation not yours (403),
  blocked by me (Unblock), blocked by them, muted, the listing taken down.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/shop/pages-messages.works.spec.ts` (serial, real API and DB): signed out shows the log-in block; a new account
sees the empty state and no Messages entry; "Message seller" on the item page opens one conversation (pressing it again reuses
it: one DB row) and lands in it; the seller's nav and row show the API's unread count (2), opening it sets `sellerReadAt` and both
counts go; a stranger opening the conversation sees it refused; on a phone the list and the conversation are one pane at a time,
the composer above the tab bar, with a way back. The conversation's own actions (send, code warning, live delivery, report,
block) are `components-chat-thread.works.spec.ts`.

## Reference comparison

Read 2026-11-08 (baselines at 390/768/1440): built on components/chat-thread and pages/shop-lockers. The head (title, one-line
purpose, the quiet "3 conversations · 2 unread" at the right) and the state blocks are the My lockers page's; the panes follow the
chat-thread's ref-02, the list beside the conversation at 768 and 1440, the conversation alone on a phone with the head hidden and
a back arrow, the composer above the tab bar (measured). Loading is the list skeleton in the panes' frame; failed, empty, signed
out and a refused conversation are template state blocks. The nav's Messages icon carries the unread count like the saved heart.
