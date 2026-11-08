# components/chat-thread

Listing chat: the conversation, the composer and the conversation-list row (Phase 5E E7.2; docs/decisions/listing-chat.md).

Status: 2 references saved and checked. A chat thread has no equivalent in the gated template, so it has references of its own
(CLAUDE.md §1 rule 1); it is still drawn with the template's tokens, elements and components (rule 2a).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-jetchat.png (476x1012) | https://raw.githubusercontent.com/android/compose-samples/main/Jetchat/screenshots/screenshots.png | Android team, Jetchat (the official Jetpack Compose sample, Material 3) | 2026-11-08 | yes, design only: the README's image shows three phones of the same app on a plain lilac ground; cropped to the middle phone, the conversation screen: a header "#composers / 42 members" with search and info, grey bubbles for the other person under their avatar, name and time, a "Today" divider, my bubbles in solid indigo, and the composer "Message #composers" with a row of icons and an outlined Send; no site or page chrome |
| ref-02-chatwoot-inbox.png (2880x1554) | https://raw.githubusercontent.com/chatwoot/chatwoot/develop/.github/screenshots/dashboard.png | Chatwoot, the product's own dashboard screenshot (README) | 2026-11-08 | yes, design only: the app window alone: its own sidebar, the conversation list (avatar, name, time "1d • 34m", one-line preview with ellipsis, a green unread count), the open conversation (the other person's grey bubble at the left, mine in pale blue at the right with the time inside, centred activity lines, a yellow private note), the composer with Reply / Private note and a Send button, and a contact panel; no website, browser or page around it |

ref-01 downloaded from the repository and cropped to the one conversation screen (the other two phones are a menu and a
profile). ref-02 downloaded as-is.

## What the real app has

- `GET /api/chat/threads`: each thread with `item` (id, title, price, imageUrl, status), `other` (id, fullName, avatarUrl), `role`
  (BUYER / SELLER), `lastMessage` (body empty when hidden), `unread`, `blockedByMe`, `blockedMe`. `GET /api/chat/unread` → total.
- `GET /api/chat/threads/:id/messages`: `thread` (+ item, other, role), `messages` oldest first (id, senderId, body, createdAt,
  reportedAt, reportedById, hiddenAt), `blockedByMe`, `blockedMe`. Reading marks the thread read.
- `POST /api/chat/threads/:id/messages {body, confirmCode?}`: 201; 400 field errors (1-1000 chars); 403 blocked, or muted with
  `mutedUntil`; 429 too fast; 409 `{code: LOOKS_LIKE_CODE, message}` for a code-shaped word until sent again with `confirmCode`.
- `POST /api/chat/messages/:id/report {reason}` (the recipient, once); `POST/DELETE /api/chat/blocks`.
- `/ws/chat?token=` pushes `CHAT_MESSAGE`, `CHAT_READ`, `CHAT_HIDDEN` to both parties.

## What we take

- ref-01 (Jetchat): **the conversation as one column of soft rounded bubbles, the other person's on a neutral surface and mine
  filled with the accent**, consecutive messages from one sender stacked tight under one group, **a centred day divider**
  ("Today") between days, and **a composer pinned at the bottom** with its placeholder naming who it goes to and Send at the
  right, quiet until there is text.
- ref-02 (Chatwoot): **the list row**: avatar, name, the time at the right, a one-line preview cut with an ellipsis and **an
  unread count badge** at the right; **mine aligned right and theirs left** with the time small under the bubble; on a wide
  screen **list and conversation side by side** (two panes), one at a time on a phone.

## What we deliberately do not take

- Avatars beside every bubble (ref-01): a thread has exactly two people; the header names the other one.
- Channels, members, mentions, emoji, photos, voice, rich text, private notes, activity lines and the contact panel (ref-02):
  chat is text only (the decision record), and the listing is what gives the context.
- Blue/indigo bubbles: ours are the palette's accent (mine) and the raised paper surface (theirs).
- Read ticks: the API keeps a per-thread read time only.

## Our states to design

- Bubble: mine, theirs, grouped, a removed message ("Removed by an admin"), a message I reported ("Reported"), sending.
- Thread: the listing at the top (photo, title, price, its status), a day divider, empty ("Say hello: ask about the item"),
  blocked by me (composer replaced by "You blocked …" + Unblock), blocked me (composer off, "You cannot message this person"),
  muted (composer off, until when).
- Composer: empty (Send disabled), typing, too long (error), sending, refused (the API's message), the code warning dialog.
- Row: read, unread with its count, selected, the listing sold, my own listing (I am the seller) vs. one I asked about.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/shop/components-chat-thread.works.spec.ts` (live harness cell, real API and DB): a buyer opens a thread on a real
listing and sends → the message is stored (DB row) and shown as mine; a code-shaped word opens the warning, Cancel sends nothing,
Send anyway stores it; an empty message cannot be sent; the seller sees the message arrive live over /ws/chat without reloading
and the unread count; the recipient reports a message → `reportedAt` set; blocking stops sending (403 shown).

## Reference comparison

Read 2026-11-08 (the harness baselines at 390/768/1440 and `review/side-by-side-ref-01/02`):
- Matches ref-01 (Jetchat): one column of soft rounded bubbles, mine filled (our ink where Jetchat has indigo) and theirs on the
  raised paper surface; a run from one sender stacks tight with the inner corners tightened; a centred day divider ("Yesterday",
  "Today") on a hairline; the composer pinned at the bottom with the placeholder naming who it goes to ("Message Ivy") and Send at
  the right, quiet (disabled) until there is text.
- Matches ref-02 (Chatwoot): the list row (avatar, name, time at the right, the listing on the second line, a one-line preview
  cut with an ellipsis, the unread count as a pill at the right, the read row quiet and the unread one in bold); mine at the right,
  theirs at the left, the time small under the run instead of inside the bubble.
- Deliberately different: no avatar beside each bubble (two people; the header names the other one); our own listing card above
  the conversation (neither reference has one: a chat here is always about a listing); "Removed by an admin" as an outlined,
  italic bubble; a flag at the side of the other person's bubbles to report it, and "Reported" once done; the code warning is the
  template's ConfirmDialog with a danger action ("Send anyway").
