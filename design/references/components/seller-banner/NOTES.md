# components/seller-banner

Become-a-seller prompt

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-atlassian-section-message-discovery.png (1464x256) | https://atlassian.design/components/section-message/examples (example "Discovery") | Atlassian Design System, Section message, discovery appearance | 2026-11-05 | yes, design only: the one example element captured at 2x, a pale purple rounded block with a small glyph at the top left, a bold title "Your managed accounts now include Trello access", two lines of body, and one link action "See who's using Trello"; no docs chrome, no code panel |
| ref-02-dribbble-upgrade-card.png (1504x1128) | https://dribbble.com/shots/9332492-Upgrade-Card-UI-Design | Dribbble shot 9332492, Upgrade Card UI Design (Ildiko Gaspar) | 2026-11-05 | yes, design only: the shot's own image, a white card on a plain lavender ground with an illustration at the left, a title "Stay one step ahead!", one line, a solid "Upgrade to Premium" button under the text, and a close X at the top right; no site chrome |

ref-01 captured by a Playwright element screenshot (deviceScaleFactor 2) of that one example; ref-02 downloaded from the shot's
own srcset (1504w). Rejected: Dribbble 2950378 (an 800 px GIF), Primer Banner upsell and dismiss-with-actions stories
(placeholder "Button" labels, no invitation), Material banner study figures (messages, not an invitation).

## What the real app has

- `PATCH /api/users/me/role` (authenticated): a BUYER becomes a SELLER at once (no review), 400 "Role upgrade only available
  for BUYER accounts" for anyone else, writes a `ROLE_UPGRADED` audit row. `usersApi.upgradeToSeller()` in the shop.
- `GET /api/config/platform-fee` (public) `{ feePct }`: the share UniThrift keeps; `GET /api/lockers/plans` (public): the
  locker rental plans with their prices. Both are read, never typed (G5).
- Today `components/unithrift/become-seller-banner.tsx`: a floating card over the page on a 50 % coin flip per page change,
  once per session, with the mascot, "Become a Seller", "List your items and earn…", "Join" that upgrades on one press.

## What we take

- ref-01: **an in-flow block in a calm "discovery" tint**, not a floating popup: a small glyph at the top left, a bold title,
  a short body, the action under the text. Ours sits in the page (Browse, Profile), never over it.
- ref-02: **an illustration at the left, a title, one line, one solid button under the text, a close X at the top right**.
  Ours: the shop's glyph tile (no stock illustration), "Sell on UniThrift", one line, "Start selling", Not now / close.
- New content (real numbers): **what selling costs, from the API**: "UniThrift keeps {feePct}% of each sale" and "lockers from
  ₱{cheapest plan}", plus the three steps (list, drop off in a locker, get paid to your wallet).

## What we deliberately do not take

- ref-01: the purple, the link as the action, the docs' dense type.
- ref-02: the gradient button and its glow, the stock target illustration, "Premium" upsell wording, the drop shadow card
  floating on a coloured ground.
- From today's banner: the coin flip and the floating position over the page (a prompt that appears at random is not
  testable and covers content), one-press "Join" without saying what it means.
- Never: a fee or price typed in the copy; a promise of earnings.

## Our states to design

- **invite** (a BUYER): glyph, title, line with fee and cheapest locker read from the API, three short steps, "Start selling"
  (primary) and "Not now" (quiet), close X.
- **confirm**: pressing Start selling asks once in place ("Your account becomes a seller account. You can still buy.") with
  "Yes, make me a seller" / "Cancel"; busy while the request runs.
- **done**: "You're a seller now" with "List an item" (link to the listing page), the role refreshed.
- **error**: the API's own reason (400) or offline, shown in the banner; nothing changed; Try again.
- **facts loading**: the fee/locker line as a skeleton; **facts failed**: the line drops the numbers, the invite still works.
- Not shown at all: signed out, SELLER, ADMIN, or dismissed (Not now / close remember it per browser:
  `ut_seller_banner_dismissed`).
- Layout: phone (stacked, buttons full width), from 768 (glyph | text | actions on a row); reduced motion.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=seller` (the real banner for whoever is signed in):
1. **A BUYER sees the invite** with the fee and the cheapest locker equal to `GET /api/config/platform-fee` and
   `GET /api/lockers/plans`.
2. **Start selling → confirm → Yes** sends `PATCH /api/users/me/role`; the DB row's role is SELLER, an audit row
   `ROLE_UPGRADED` exists, the banner shows "You're a seller now" with a link to list an item.
3. **Cancel** on the confirm sends nothing; **Not now / close** hide it, write the flag, and a reload keeps it hidden; nothing
   is sent.
4. **Not shown** to a SELLER, an ADMIN or a signed-out visitor.
5. **Failures**: the API's 400 (an account that is already a seller in the DB while the page still thinks BUYER) shows its
   reason and changes nothing; offline shows the offline line and Try again.
