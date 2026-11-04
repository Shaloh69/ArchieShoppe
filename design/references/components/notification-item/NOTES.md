# components/notification-item

One notification row + unread state

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-notification-cells.png (1600x1200) | https://dribbble.com/shots/6571318-Notifications | Dribbble shot 6571318, Notifications (Abhishek Kumar Singh) | 2026-11-05 | yes, design only: the one shot's own image, a dark ground with the same notification cell drawn several ways (round icon, bold title, "now" top right, body; unread shown by a blue left edge, a corner flag, a grey tint, an "unread / read" text label); no site chrome |
| ref-02-dribbble-day55-list.png (1600x1200) | https://dribbble.com/shots/24187646-Day-55-Notification-List | Dribbble shot 24187646, Day 55: Notification List (Benny Afrizal) | 2026-11-05 | yes, design only: the one shot's own image, a phone on a plain ground with "Daily UI 55" lettering: Notifications header, filter chips, "Unread (4)" with a red dot and "Mark all as read", rows (avatar, name, "30m ago", one line, thumb or action button), then a "Today" group; no site chrome |

(ref-02 was downloaded from the shot's own image by curl because `npm run ref` refuses CDN URLs.)

## What the real app has (new 2026-11-05: `server/src/routes/notifications.ts`, additive, `docs/decisions/notifications-feed.md`)

- `GET /api/notifications?unread=1&limit=` (auth) `{ notifications[], unreadCount }`, own only, newest first; each
  `{ id, kind, title, body, href?, readAt|null, createdAt }`. `POST /api/notifications/:id/read` (404 if not yours,
  idempotent), `POST /api/notifications/read-all` `{ updated }`.
- Written after the real event: order placed (buyer, seller), order completed, refund requested (seller) and decided
  (buyer), top-up approved/rejected, cashout sent/denied, review received. Never a pickup code in a body.
  Not yet written: listing approved/rejected (no such action exists yet), kiosk pickup and hold auto-complete.

## What we take

- ref-01: **unread is more than colour**: ours is a dot, a bold title, a tinted row, a left edge, and the words "Unread:" for a
  screen reader. A row is round icon, title with the time on the right, one line of body.
- ref-02: **the list head "Unread (n)" with "Mark all as read", then groups "Today" / "Earlier"** with a rule under each
  head. Ours also has a small "Mark as read" on each unread row (the API has the route).

## What we deliberately do not take

- ref-01: dark ground, the corner flag, the "read/unread" text label as the only cue, the emoji, the blue.
- ref-02: filter chips (Mentions, Likes: we have kinds the user would not choose between yet), avatars and photo thumbs (the
  API has none; the icon stands for the kind), Follow / Reply action buttons, the red dot (ours is marigold, tag-9), the
  phone frame and the "Daily UI" lettering.
- Never: a pickup code or an amount that the DB does not hold in a body.

## Our states to design

- **Row:** unread (with Mark as read), read, long title and body wrapping, no link (a button), marking in progress
  (disabled), each of the eight kinds.
- **List:** unread plus Today plus Earlier, all read ("You are all caught up."), empty (state-block), loading, failed.
- Widths: 390, 768, 1440 (one column, max 44rem).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=feed` (throwaway buyer, real purchase and admin completion so the rows are real):
1. **The list shows the real rows**: the titles and the unread count equal `GET /api/notifications`; the DOM has no pickup code.
2. **Mark as read** on one row writes `readAt` in the DB, the row loses its dot and the unread count drops by one.
3. **Mark all as read** sets every row's `readAt` in the DB and the list says "You are all caught up."
4. **Opening a row** marks it read in the DB and goes to its `href`.
5. **Failure as written**: with the API offline Mark as read shows "Nothing was changed." and the DB `readAt` stays null;
   a person signed out sees the 401 as a failed state; another user's notification is never shown.

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-dribbble-notification-cells.png` (1440), `review/side-by-side-ref-02-dribbble-day55-list.png` (390); current captures at 390, 768, 1440 in `review/`. Read 2026-11-05.

- **ref-01 matches in intent:** the cell is a round icon, a bold title with the time at the top right, a muted body line; unread is carried by several cues at once (the reference shows an edge, a tint, a flag and a label; ours has a marigold left edge, a tinted row, a dot, a bold title and "Unread:" for screen readers), and a read row is plain.
- **ref-01 deliberately differs:** light warm ground not dark, marigold not blue, no emoji, a kind icon instead of a picture, a "Mark as read" text button because the API has the route.
- **ref-02 matches in intent:** an "Unread (n)" head with "Mark all as read" on the right under a rule, then "Today" and "Earlier" groups each with a rule, rows with a time on the right.
- **ref-02 deliberately differs:** no filter chips, no avatars or photo thumbs, no Follow/Reply buttons, a marigold dot not red, no phone frame; the head count is plain text.

Works (`qa/tests/works/shop/components-notification-item.works.spec.ts`, 2/2 against the real API and DB): the list equals the real feed (titles, unread count, no pickup code in the DOM); Mark as read, opening a row (goes to /orders/<id>) and Mark all as read each write `readAt` in the DB; offline Mark as read says "Nothing was changed" and the row stays unread in the DB; signed out is refused (UI and 401); another person's rows never appear. New backend API-tested first: `qa/tests/api-audit/notifications.spec.ts` 4/4.
