# shop/components/nav

Top bar + mobile bottom nav

Status: 5 references saved.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-nav-bar-active.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmalnqdza-02.png?alt=media | Material Design 3 (Google), Navigation bar: 4 destinations, compact window | 2026-11-01 | yes, design only: M3's figure on its lilac canvas, the bottom of a phone (a song list, then the bar): Home, Browse, Radio, Library, icon over label, Home's filled icon on a tinted pill |
| ref-02-m3-nav-bar-badges.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fmg0wmphl-02.png?alt=media | Material Design 3 (Google), Badges on a navigation bar's destinations | 2026-11-01 | yes, design only: M3's figure, the bottom of a phone (a mail list, a FAB, then the bar): Mail "999+", Chat "10" (selected pill), Rooms a dot, Meet "3", each badge on the icon's top-right corner |
| ref-03-apple-ipad-top-tab-bar.png (1350x1012) | https://developer.apple.com/tutorials/images/com.apple.HIG/ipad-tab-bar-music-app@2x.png | Apple Human Interface Guidelines, Tab bars: iPad tab bar at the top (Music) | 2026-11-01 | yes, design only: one iPad screen of Music (its status bar is the device's): the tab bar at the top, Home / New / Radio and search in one capsule, Home selected on a white capsule, the account circle at the top right |
| ref-04-apple-tab-bar-five.png (1480x494) | https://developer.apple.com/tutorials/images/com.apple.HIG/tab-bar-landscape@2x.png | Apple Human Interface Guidelines, Tab bars: five tabs, landscape and portrait iPhone | 2026-11-01 | yes, design only: Apple's figure, two blank iPhones, each with a five-tab bar; landscape puts the label beside the icon, portrait under it; Tab 1 selected (blue, on a lighter capsule) |
| ref-05-govuk-service-navigation.png (2880x240) | https://design-system.service.gov.uk/components/service-navigation/with-service-name-and-navigation/index.html | GOV.UK Design System (Government Digital Service), Service navigation: service name and navigation | 2026-11-01 | yes, design only: the example page holds only the component: "Service name" in bold, three links, item 2 current with a thick underline bar on the band's bottom rule |

Ruled out while choosing (2026-11-01): Fluent 2's web Nav (`nav1..17`: a side drawer, not a top bar
or a tab bar; the 641+ px and 640 px figures are drawers too), Apple's badge figure
(`tab-bar-badges-iphone@2x.png`, 536x580, under the gate's 1000 px; ref-02 shows the same idea),
Apple's anatomy callouts (596x184, too small, and redlines), M3's medium-window bar (`malqhln7-03`:
horizontal items in a bottom bar, which our 768 px top bar already covers) and M3's library page
(`m0fp4omq-08`: its point is the tabs at the top of the page, which is `shop/components/tabs-segmented`).
Our scrapped `ShopNav` (gradient wordmark, six links for everyone, a pill behind the current link)
never counts.

## What the real app needs (measured 2026-11-01: the code, the API, the local DB)

- **Who is signed in** comes from the auth context: `silentRefresh` then `GET /api/auth/me`, which
  returns `{ user: { id, email, fullName, avatarUrl?, role: BUYER | SELLER | ADMIN, walletBalance, ... } }`.
  `walletBalance` is a decimal string (pesos). While it resolves, `loading` is true; then the user
  or nobody.
- **Saved count**: `GET /api/wishlist` returns `{ items }`, only the saved items still ACTIVE (a sold
  or withdrawn item stops counting). There is no count endpoint; the length of `items` is the count.
  401 when signed out.
- **Destinations that exist today**: `/browse` (+ `/item/[id]` under it), `/sell`, `/listings`,
  `/history` (+ `/refunds/...` under it), `/wallet`, `/profile`. `/saved` is a NEW page in INDEX
  (`shop/pages/saved`, not built yet): the nav links to it now; until that page is gated the link
  lands on the 404. Today's nav shows Listings to buyers (a page that lists nothing for them) and
  hides only Sell.
- Roles: a BUYER cannot list (`POST /api/items` is seller-only), so Sell and Listings are for
  SELLER and ADMIN, as today's Sell rule already does.

## What we take

- ref-05 (GOV.UK service navigation): **on a wide screen the nav is a row of plain text links after
  the service name, the current one marked by a thick bar on the band's bottom rule**, not a pill.
  Ours at 768 and up: "UniThrift" then Browse, Sell, Listings, Orders as links; the current link
  ink and semibold with a 3 px ink bar on the bar's bottom rule; the others `paper-11`. A link to the
  current page has `aria-current="page"`.
- ref-03 (Apple, iPad tab bar at the top): **at tablet width and up the destinations move to the
  top, and the account sits alone at the top right**. Ours: from 768 there is no bottom bar; the
  avatar (shop/elements/avatar, solid ink because it is you) is the Profile link at the far right.
- ref-01 (M3 navigation bar): **on a phone, a bottom bar of icon over label, the current one's icon
  filled on a tinted pill**; labels always shown. Ours below 768: the same, the pill `tag-4`
  (marigold, the palette's "look here"), the current icon the fill twin, its label semibold ink.
- ref-04 (Apple, five tabs): **never more than five**, each an even share of the width. Ours:
  three for a buyer (Browse, Orders, Profile), five for a seller (Browse, Sell, Listings, Orders,
  Profile).
- ref-02 (M3 badges): **a count sits on the icon's top-right corner, "999+" past the cap**. Ours:
  the saved count on the heart in the top bar (shop/elements/chip-badge's CountBadge, ink, "99+",
  heard as "3 saved items"); nothing at 0.

## What we deliberately do not take

- ref-01/02: M3's lilac, the device frame, M3's red badges (red reads as an error on a shop that
  uses brick for money problems; our count is ink), its separate tonal surface for the bar (ours is
  the paper with a rule above it, as the top bar has one below).
- ref-03/04: Liquid Glass (the blurred, floating capsule): it fails contrast over item photos and
  is iOS's material, not a web shop's; Apple's blue tint; ref-04's landscape side-by-side labels
  (we switch to the top links at 768 instead).
- ref-05: GOV.UK's blue links and grey band; its service name in bold Arial. Our wordmark is the
  title face.
- Today's nav: Listings for buyers, Wallet as a link that only repeats the balance, the gradient
  wordmark, six tabs on a phone.

## The component to build (shop only)

`client/shop/components/nav/` (`nav.tsx`, `nav.css`).

| Export | What | Notes |
|---|---|---|
| `destinations(role)` | the links a role gets, in order | Browse; Sell and Listings for SELLER/ADMIN; Orders; Profile (bar only) |
| `currentKey(pathname)` | which destination a route belongs to | `/item/*` is Browse, `/refunds/*` is Orders, `/wallet` is the balance, `/saved` the heart |
| `TopBar` | the top bar | `session` loading / out / in (user), `savedCount`, `pathname`, `placement` sticky or inline |
| `TabBar` | the phone's bottom bar | `session`, `pathname`, `placement` fixed or inline; hidden from 768 |
| `SiteNav` | both, wired | auth context + `useSavedCount` + `usePathname` |
| `useSavedCount(user)` | `GET /api/wishlist` length | re-read on route change and on the `unithrift:saved-changed` event; `null` while reading or failed |

Top bar contents: **signed in**: wordmark, [768+: links], the wallet balance (a wallet glyph and
`formatPeso(walletBalance)`, a link to `/wallet`, heard "Wallet, ₱1,234.50", current on `/wallet`),
the saved heart with its count (a link to `/saved`, heard "Saved items, 3"), [768+: the avatar to
`/profile`, at 1440 with the first name and the role beside it]. **Signed out**: wordmark, [768+:
Browse], "Log in" (outline) and "Sign up" (primary). **Loading**: wordmark and quiet bars where the
balance and account will be, so nothing jumps; the bottom bar keeps its height.

## Our states to design

- Top bar: loading, signed out, buyer, seller, admin; each destination current (and none);
  balance ₱0.00, an ordinary one, a five-digit one; saved 0, 3, 120 (99+); a long name; saved
  count unreadable (no badge, the heart still a link).
- Bottom bar: buyer (3), seller (5), loading; each tab current; at 390 five tabs fit with 44 px
  targets.
- Each link: rest, hover, focus-visible (2 px ink ring), active (pressed); a current link.
- Reduced motion: the badge's pop is the only motion; nothing else moves.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/nav?live=1`, the real `SiteNav` with the real auth
context and API):
1. **Signed out**: Log in and Sign up, no balance, no heart, no bottom bar; Log in goes to
   `/auth/login`.
2. **A buyer**: a throwaway buyer funded through a real approved top-up: the balance equals
   `GET /api/wallet/balance` and the DB's `users.walletBalance`; the links are Browse, Orders (no
   Sell, no Listings); the saved count is absent at 0; a seller's live item saved through
   `POST /api/wishlist/:id` and the `saved-changed` event shows 1, equal to `GET /api/wishlist`;
   removing it takes the badge away.
3. **A seller**: Browse, Sell, Listings, Orders; the role shown is the DB's.
4. **Following a link** moves to that route: Log in, the balance, a top-bar link (1440) and a bottom
   tab (390). Which destination is current follows the route (`aria-current="page"`, one place per
   bar): an item is Browse, a refund Orders, the wallet the balance, the profile the account; the
   harness's own route marks nothing. (The live nav cannot be seen on a real route yet: the pages
   still mount the scrapped `ShopNav` until each is rebuilt, so the mapping is proven on the
   harness frames, which take the route as a prop.)
5. Keyboard: wordmark, the links, balance, saved, account in that order.
6. On a phone the seller's five tabs are each at least 44 x 44, the top-bar links and the account
   are hidden, and the bottom bar is shown.

## Reference comparison (review/side-by-side-*.png, read 2026-11-01)

`gate.json` `compareAt` sets each reference beside the width it is about: the phone bars (ref-01, 02,
04) beside 390, the iPad top bar (ref-03) beside 768, GOV.UK (ref-05) beside 1440.

- ref-01 (M3 navigation bar): **matches its intent.** Icon over label, labels always shown, even
  shares, the current icon filled on a pill (56 x 32, M3's own size). **Differs on purpose:** the
  pill is marigold `tag-4`, not lilac; the bar is the paper with a rule above, not a tonal slab; no
  device frame or gesture bar.
- ref-02 (M3 badges): **matches.** The count sits on the icon's top-right corner, grows to the
  right, caps as "99+". **Differs:** ink, not red (red is the shop's money-problem colour); it lives
  on the top bar's heart, not on a bottom tab, because Saved is reached the same way by every role;
  the heart keeps 12 px after it so "99+" never touches the avatar.
- ref-03 (Apple, iPad tab bar at the top): **matches.** From 768 the destinations are at the top
  and the account is alone at the far right. **Differs:** no Liquid Glass capsule (contrast over
  item photos), the links start after the wordmark rather than centred, and the balance and the
  heart sit between the links and the account.
- ref-04 (Apple, five tabs): **matches.** Five is the most (a seller), each an even share, the
  current one on a lighter capsule. **Differs:** three for a buyer instead of padding with
  destinations a buyer cannot use; no landscape label-beside-icon form (the top bar takes over at
  768).
- ref-05 (GOV.UK service navigation): **matches.** The service name then plain text links, the
  current one marked by a thick bar on the band's bottom rule (ours 3 px ink, on the header's
  rule). **Differs:** ink and `paper-11`, not GOV.UK blue; no grey band; the wordmark in the title
  face with the locker mark.

## Findings while building (2026-11-01)

- "99+" ran into the avatar at 768 and 1440 on the first look (a badge grows right from the
  icon's corner): the heart keeps 12 px after it.
- `npm run compare` set every reference beside the widest capture, where the phone's bottom bar
  is hidden; `gate.json` now takes `compareAt` (additive, default unchanged).
- The pages keep the scrapped `ShopNav` until each page is rebuilt (CLAUDE.md §1.2: components are
  gated in isolation before any page uses them). `/saved` is linked now and 404s until
  `shop/pages/saved` is built.
