# Live chat on listings (Phase 5E E7)

Date: 2026-11-08. Owner, 2026-11-08: "Add Live Chat to the Listings to the sellers and buyers as well." The design was first noted
in `locker-stock-and-open-recording.md` §9; this record fixes it before code.

## Shape

- **One thread per (listing, buyer).**
  - The buyer starts it from the item page ("Message seller").
  - The seller never starts a thread on their own listing.
  - A thread outlives a sale: it is kept with the listing's history.
- **Sending is REST; delivery is live.**
  - `POST /api/chat/threads/:id/messages` validates, rate-limits, checks blocks and mutes, and stores the message.
  - The server then pushes it over `/ws/chat` to every socket of both parties.
  - The socket is for delivery only: a client that misses it still sees the message on its next load. Nothing is lost when the
    socket is down.
- **`/ws/chat?token=<access token>`** is authenticated the way `/ws/admin` is, but any signed-in role may connect. A socket
  receives only its own user's events:
  - `CHAT_MESSAGE {threadId, message}`
  - `CHAT_READ {threadId, readerId, at}`
  - `CHAT_HIDDEN {threadId, messageId}`

  It accepts no commands (a sent frame is ignored), so no new attack surface is added.
- **Text only** at first: 1 to 1000 characters, no photos.

## Tables (additive migration)

| Table | Columns |
|---|---|
| `chat_threads` | `itemId`, `buyerId`, `sellerId`, `lastMessageAt`, `buyerReadAt`, `sellerReadAt`; unique (`itemId`, `buyerId`) |
| `chat_messages` | `threadId`, `senderId`, `body`, `createdAt`, `reportedAt`, `reportedById`, `reportReason`, `reportDismissedAt`, `hiddenAt`, `hiddenById` |
| `chat_blocks` | `blockerId`, `blockedId`; unique pair |
| `users` | `chatMutedUntil` (nullable): an admin's mute |

`NotificationKind` gains `CHAT_MESSAGE`. A notification is written only when a message arrives in a thread the recipient had
already read up to date, so a burst of messages makes one notification, not twenty.

## Rules (each API-tested)

- **Who reads.** Only the two parties read a thread or its messages. Anyone else gets 403, an admin included: admins read
  reported messages and their thread through the moderation endpoints.
- **Blocks.** If either party blocked the other, sending is refused (403), and so is starting a new thread with them.
  Unblocking restores both.
- **Muted.** A user muted by an admin (`chatMutedUntil` in the future) cannot send (403, with when the mute ends).
- **Rate limit.** At most 20 messages per minute per sender, counted in the DB so a restart does not reset it (429).
- **Codes.** A message containing a word shaped like a pickup or seller code (6 characters from the code alphabet, with at least
  one digit and one letter) is refused with 409 `LOOKS_LIKE_CODE` and the warning text, unless it is sent again with
  `confirmCode: true`. A code shared in chat lets someone else open the locker. The warning makes the sender think, and the
  sender decides.
- **Reports.** Only the recipient of a message reports it, with a reason, once.
  - An admin hides it: everyone then sees "Removed by an admin" and the body is no longer served.
  - Or dismisses the report.
  - Admins can mute a user for a number of hours, and unmute.
- **Unread.** Messages from the other party newer than the reader's `*ReadAt`. Opening a thread's messages marks it read.
  `GET /api/chat/unread` gives the total for the nav badge.

## Endpoints

- **User:**
  - `POST /api/chat/threads {itemId}` (get or create)
  - `GET /api/chat/threads`
  - `GET /api/chat/unread`
  - `GET /api/chat/threads/:id/messages`
  - `POST /api/chat/threads/:id/messages {body, confirmCode?}`
  - `POST /api/chat/messages/:id/report {reason}`
  - `POST /api/chat/blocks {userId}`
  - `DELETE /api/chat/blocks/:userId`
  - `GET /api/chat/blocks`
- **Admin:**
  - `GET /api/chat/admin/reports?status=open|done`
  - `POST /api/chat/admin/messages/:id/hide`
  - `POST /api/chat/admin/messages/:id/dismiss`
  - `POST /api/chat/admin/users/:id/mute {hours}`
  - `POST /api/chat/admin/users/:id/unmute`
  - `GET /api/chat/admin/threads/:id` (the thread around a report)

## Not done, deliberately

- No photos, typing indicators or read receipts beyond the per-thread read time.
- No end-to-end encryption: admins must be able to act on reports.
- No chat on the kiosk.

## Shop side (E7.2, 2026-11-08, session 13)

- `/messages`: the conversations beside the open one from 768 px (Chatwoot's two panes), one pane at a time on a phone with a
  back arrow; the listing sits above every conversation. "Message seller" on the item page opens (or reuses) the conversation.
- **The nav's Messages entry appears once the account has a conversation.** `GET /api/chat/unread` gained an additive `threads`
  count for this. Reasons: an empty inbox icon is a promise with nothing behind it; conversations start where the question is
  (the item); a seller's first message also arrives as a notification that links to /messages; and the seeded accounts every
  gated shop baseline signs in with have no conversation, so no gated nav baseline moved.
- Production needs the shop's `/ws/chat` rewrite (`client/shop/next.config.js`), beside `/ws/admin`.
