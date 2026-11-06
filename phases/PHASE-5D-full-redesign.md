# PHASE 5D — Full redesign of every page, component and element (owner-directed)

**Owner ruling, 2026-10-30:** *"Lets do a next session Purely Redesigning the whole System.
Each Page from admin to Shop to Kiosk. All of the templates you got are just images from the
main page, Practically Unusable. The Design we have today will be scrapped All together and
will need a new Design."* Two rules came with it, now `CLAUDE.md` §1.1 and §1.2, which the
owner said must be obeyed regardless:

1. Each component, page, element, sprite, loading screen, animation (top-ups, moving
   elements) and the theming has its own set of references, and is built from them.
2. Never start a new page or component unless the current one passes extensive Playwright
   comparison testing.

The same day the owner added three more, also binding: references are **per app** (shop,
admin and kiosk each have their own complete set, tied only to that app and its pages); the
redesign **adds every missing page and feature** each app can have; every existing page is
**rebuilt with a different layout and new content, not improved** ("Refining all pages, NOT
improving it: different layout, adding new content too"); everything is **tested working,
not just designed**; and **"if something needs a new endpoint, create them and test
it also"** (`CLAUDE.md` §2: additive only, API-tested before the page).

This phase supersedes the unfinished parts of Phase 5B (§5B.7's page-by-page revamp): that
work restyled the current design; this replaces it. Out of scope, as always (`CLAUDE.md`
§2): business logic, API contracts, the DB schema, WebSocket shapes. Keep every flow's
behaviour and every string the functional specs rely on unless the spec is updated with a
reason. New backend is allowed only where a NEW page needs it, additively (`CLAUDE.md` §2).

Branch: `redesign/phase-5d-full-redesign`, stacked on `redesign/phase-5c-paymongo-gateway`.

> **Scope change, owner ruling 2026-11-04 (`CLAUDE.md` §0, `docs/decisions/one-template-shop-kiosk-revamp.md`):**
> one overall template (the shop's reference sets), not one per app; the revamp applies to
> **shop and kiosk only**; admin is **not revamped** but stays in every full test; the **new admin
> pages** are added, built from the template. Where §5D.4 and §5D.5 below disagree with the older
> text above, they win.

## 5D.0 — Clean slate and rules (2026-10-30)

- [x] Deleted every captured template (`design/templates/`, 65 files, gallery/search page
      screenshots) and the scratch captures (`design/screenshots/`, `design/qa-report/`,
      gitignored). `design/baselines/` kept: it guards the live system until each page's
      baseline is replaced by its redesign.
- [x] New structure, per app (owner, same day): `design/references/{shop,admin,kiosk}/
      {theming,elements,components,sprites,loading,motion,pages}/<item>/`, a `NOTES.md` per
      item (205 items: shop 72, admin 78, kiosk 55, including 23 NEW pages), `README.md`
      (what counts as a reference) and `INDEX.md` (Refs / Built / Works / Gated, work order).
- [x] Rules written into `CLAUDE.md` §1.1/§1.2 and the per-turn gates hook.

## 5D.1 — Gate tooling, before any design work (§1.2 cannot be met without it)

- [x] A reference capture script that saves one design at full resolution from a single
      URL and refuses search/gallery/collection URLs; writes the row into the item's
      `NOTES.md`. (The old `_scratch-capture-refs.ts` captured whole search pages; deleted.)
      `npm run ref` (`qa/scripts/capture-reference.ts`): 16/16 URL shapes classified right,
      a Dribbble search refused with exit 2; thumbnail grids and < 1000 px refused; the row's
      **Checked** cell starts `NOT YET` (owner rule, 2026-10-30: always look at each image,
      design only, never the page around it; the gate fails unchecked refs).
- [x] `npm run compare -- <app>/<kind>/<item>`: Playwright capture of an item beside each of
      its references, saved to the item's `review/` folder. Also `--before` (existing pages,
      never overwritten) and `before-after-<vp>.png`.
- [x] Visual projects per viewport: shop and admin at 390x844, 768x1024, 1440x900; kiosk
      at 1080x1920. Redesign specs use `maxDiffPixelRatio: 0.005` (the current 2% hid real
      changes three times in October: §5B.7 notes in `docs/PROGRESS.md`). `rd-<app>-<width>`
      in `playwright.config.ts`; `shot()` adds a reduced-motion baseline per capture.
- [x] A component harness route per app (shop already has `/design-system`) that renders
      every variant and state of each element/component for isolated captures.
      `/harness/<kind>/<item>` in shop, admin and kiosk (`client/<app>/harness/registry.ts`);
      404 in a production build unless QA mode; the kiosk idle guard skips it.
- [~] Frozen fixtures for every data-driven page state (`qa/fixtures/visual/`), so loading,
      empty, error and populated are all deterministic. `npm run fixtures` (from gate.json)
      verified against the real API (a list frozen and emptied, codes blanked); `withState()`
      serves them, holds (loading) or 500s (error). Not yet exercised by a page: the first
      data-driven page proves it. A non-list response (wallet balance) is unchanged by
      "emptying": such a state needs a hand-written fixture.
- [x] A `stable` runner: the item's visual set three times in a row, no updates between.
- [x] Functional ("works") spec scaffolding per app (`qa/tests/works/{shop,admin,kiosk}/`):
      throwaway-fixture helpers (buyer, seller, funded wallet, listed item, order, refund),
      DB assertions through the API, cleanup that always runs. Every item's works spec lives
      here and runs in the gate. `qa/tests/works/_works.ts`; scaffolds 6/6 across the three
      apps, 0 leftover rows (also after a failing run); cleanup refuses a non-local DB and any
      account that is not a `works-*` throwaway.
- [x] `npm run gate -- <item>`: every §1.2 check in order (references incl. Checked, cited,
      evidence, tolerance, works, 3-run stable, the app's whole visual suite, typecheck,
      `next build` into `.next-gate/`), written to the item's `review/GATE.md`.

## 5D.2 — New backend the NEW pages need (built and API-tested before their page)

Each: additive route(s) and, where needed, a new table or nullable column by Prisma
migration; a `docs/decisions/` note; API audit specs (happy path, auth/role, validation, the
invariant it touches) and an endpoint-matrix entry. Applied to the live DB only by a deploy,
after a backup.

- [ ] Seller edits or withdraws a listing (`PATCH /api/items/:id`, withdraw) for
      `pages/shop-listing-id`: only the owner, only while no order holds it; withdraw frees
      the slot and says what happens to the plan fee.
- [ ] Notifications feed (table + `GET /api/notifications`, mark read) for
      `pages/shop-notifications`: written at the real events (order ready, refund decided,
      top-up approved or rejected, cashout sent, listing approved or rejected).
- [ ] Password reset (request + confirm, single-use expiring token table) for
      `pages/shop-auth-forgot`; how the reset link reaches the student is decided and
      recorded first (no mail service exists today).
- [ ] Reject a listing with a reason (admin) for `pages/admin-listing-id`, feeding the
      seller's notification.
- [ ] Attendant alerts (table + kiosk `POST`, admin list and acknowledge, a WS push to
      admins) for `pages/kiosk-help` and `pages/admin-alerts`.

## 5D.3 — Shop, in INDEX order (next may start while one gates; owed gates always redone, owner 2026-11-01)

- [x] `shop/theming`: references, tokens, WCAG AA by script, decision record, gated.
      **palette: GATED 2026-10-30** (4 checked refs, `themes/shop.css` from
      `build_shop_palette.py`, 96 AA pairs, `docs/decisions/phase-5d-shop-palette.md`, gate PASS
      in `review/GATE.md`). **typography: GATED 2026-10-30** (3 checked refs, Bricolage + Figtree
      via next/font, nine responsive tokens in `themes/shop-type.css`, works 7/7, gate PASS 9/9
      in `review/GATE.md`). **spacing-radius-shadow: GATED 2026-10-30** (4 checked refs: GOV.UK
      responsive spacing, M3 radius scale, Atlassian elevation, Comeau shadow palette;
      `themes/shop-space.css`: sp-0..9 growing from 768, seven radii by use, warm layered
      raised/lifted/overlay shadows and surface-* roles; works 8/8, gate PASS 9/9).
      **iconography: GATED 2026-10-30** (5 checked refs: M3 grid, live area, consistent style;
      Apple SF weights/scales and variants; Phosphor 2.1.10, `themes/shop-icon.css` size-icon-xs..xl,
      `components/icon/` Icon, IconButton, meaning map, our LockerDoor/LockerOpen/Kiosk;
      `docs/decisions/phase-5d-shop-icons.md`; works 10/10, gate PASS 9/9).
      **imagery: GATED 2026-10-31** (4 checked refs: M2 aspect ratios, Wolt BlurHash, Atlassian
      spots, M2 empty state; `themes/shop-imagery.css` aspect-item/thumb/capture 3:4, 1:1, 4:3 and
      spot sizes; `components/imagery/` ItemPhoto (loading, loaded, none, broken; cover, contain;
      never filtered; same-origin /media), CapturePrint, the spot style; own fixture photos;
      `docs/decisions/phase-5d-shop-imagery.md`; works 12/12 incl. a real upload, gate PASS 9/9).
      All five shop theming items gated. Next: `elements/button`.
- [ ] `shop/elements`, then `shop/components`: each built, works, gated in isolation.
      **button: GATED 2026-10-31** (4 checked refs: M3 configurations and state layers, Radix
      variants and loading; `components/button/` Button + ButtonLink, primary ink / secondary /
      outline / ghost / danger, sm 36 / md 44 / lg 52, a currentColor state layer 8 % / 14 %, a
      bevel on ink and brick that drops 1 px when pressed, loading by aria-disabled so focus stays;
      works 8/8 incl. a held real top-up double-clicked: one POST, one row; gate PASS 9/9).
      **text-input: GATED 2026-10-31** (6 checked refs: M3 anatomy, GOV.UK prefix+error, password
      and character count, Radix search and variants; `components/text-field/` Field shell +
      TextField (₱ prefix, icon), PasswordField (Show/Hide, hidden again on submit), SearchField
      (clear, Escape), TextArea (grows, counts, never cuts); heights equal the button's; works 11/11
      incl. a real register whose 400 and 409 land on their own fields and a search whose count is
      the DB's; gate PASS 9/9).
      **select: GATED 2026-10-31** (5 checked refs: GOV.UK default and error, Chrome customizable
      select triggers, shadcn and Radix open lists; `components/select/` a real `<select>` in the
      text field's box (Field shell now shared), the OS picker on phones, and where
      `appearance: base-select` exists a paper card below the field, chosen row checked, the
      keyboard's row tinted and ringed; icon map gains `expand`; works 8/8 incl. a real listing
      whose category and condition land in `items` as the API's values and a sort and category
      whose results are the DB's; gate PASS 9/9).
      **checkbox-radio-switch: GATED 2026-10-31** (5 checked refs: GOV.UK radios with hint and
      checkboxes in error, Radix RadioCards and switch, shadcn checkbox; `components/choice/`
      Checkbox (+ mixed), CheckboxGroup, RadioGroup as a list or cards, Switch, all real inputs, the
      whole 44 px row the target; works 8/8 incl. a register whose role radio makes a SELLER row, a
      plan card whose listing carries that plan, its end date and exactly its price out of the
      wallet, a condition filter equal to the DB's count and a switch showing removed listings;
      gate PASS 9/9).
      **chip-badge: GATED 2026-10-31** (6 checked refs: M3 filter chips for shopping categories,
      multi-select and a scrolling row with a removable chip, M3 number badges and a count after a
      tab label, shadcn badges; `components/chip/` Chip (aria-pressed, ink + check when pressed, a
      count after the label, 36 px drawn in a 44 px target), ChipGroup (wrap or scroll), RemoveChip,
      CountBadge (ink / tag / outline, 99+ heard as the real count, nothing at 0) and IconCount; the
      old global button:active scale lost presses at a chip's edge, chips opt out; works 7/7 incl.
      category chips whose counts and results are the DB's and a saved count that follows the
      wishlist; gate PASS 9/9).
      **status-pill: GATED 2026-10-31** (3 checked refs: GOV.UK status tags in a table, Carbon
      status glyphs, Primer StateLabel; `components/status-pill/` StatusPill + `statusMeta`: one
      map for every OrderStatus, ItemStatus, RefundStatus, CashoutStatus and top-up string, each a
      word, a role and a glyph, finished-and-fine quiet, a held order read by its buyer and its
      seller; 4 px corners, never a chip's pill; four status glyphs added to the icon map. Found
      and fixed first: a denied refund never paid the seller, and refund/complete races
      (`fca101a`, docs/decisions/refund-deny-settles-sale.md, api-audit 5/5); works 9/9 incl.
      top-ups approved and rejected, an order through refund denial as buyer and seller, a denied
      cash-out; gate PASS 9/9).
      **avatar: GATED 2026-10-31** (5 checked refs: Radix Themes sizes, fallback, high contrast and
      card line; shadcn demo with a group; `components/avatar/` Avatar (+ AvatarFrame), `initials`,
      AvatarStack, PersonLine: circles for people, initials on manila for everyone (no hue per
      person), solid ink for yourself, photo over the initials, a broken photo keeps them, a person
      glyph added to the icon map; works 9/9 incl. a photo uploaded through "Change photo" (DB row,
      bytes served same-origin, a GIF refused before any request), a 404 photo falling back, a
      rename, and a real seller with their reviewers as the DB has them; gate PASS 9/9). Found: the
      visual compare's per-pixel threshold misses near-paper changes, so baselines are made with
      `--update-snapshots=all` and read.
      **tooltip: GATED 2026-10-31** (6 checked refs: M3 plain and rich, an icon label, rich extra
      info and dynamic positions; Carbon toggletip overview and anatomy; `components/tooltip/`
      Tooltip + TooltipIconButton (an ink one-line label that only repeats an icon-only control's
      name: 400 ms hover, at once on focus, hoverable, Escape, long-press on touch) and Toggletip
      (an ⓘ or text trigger opening a paper card with a caret, on the native Popover API: click,
      Escape, click-away, one open), `place.ts` (flip, slide, caret); works 10/10 incl. the fee card
      equal to the API and DB, following an admin fee change, and equal to the charge and the payout,
      and a save button whose tooltip follows the wishlist row; gate PASS 9/9). Found and fixed
      first: a payout that followed the fee at settlement, a hold release that could pay twice and
      wrote no commission, and a shown total a centavo off the charge (`6c4c14c`, `3a53ede`,
      docs/decisions/sale-payout-at-purchase-price.md, api-audit sale-payout 5/5).
      **price: GATED 2026-10-31** (3 checked refs: Apple Pay summary items, eBay price variants and
      item-tile anatomy; `components/price/` formatPeso (always the centavos), Price (sm, md, lg,
      muted, labelled), PriceTag (the total, then "incl. ₱60.00 service fee" as text or a toggletip
      opening the breakdown, "No service fee" at 0 %), PriceBreakdown (rows, a rule, "You pay"; the
      tooltip's fee card now uses it), SellerPrice ("You get", then what buyers pay), PriceSkeleton;
      works 4/4 incl. every listing browse serves equal to its API numbers and adding up, and a real
      ₱99 listing: ₱106.92 = API = DB, the fee to 0 % and back, the wallet charged exactly the
      headline; gate PASS 9/9). Found and fixed: the shop's `peso()` rounded money to the whole
      peso ("₱107" for a ₱106.92 charge).
      **code-display: GATED 2026-11-01** (4 checked refs: GOV.UK panel reference number, Carbon
      snippet copied, Apple boarding pass and pickup details; `components/code-display/` CodeTicket
      (a paper ticket with notches at a perforation, the code in Figtree 700 as 3 + 3, small-caps
      LOCKER / OPEN UNTIL fields, a note saying what the code does now; pickup, late, return,
      drop-off, waiting, closed), CopyCodeButton ("Copied" for 2 s; refused: the code selected and a
      hint), CodeInline, CodeChars, skeleton, and orderTicket / listingTicket mapping every
      OrderStatus and ItemStatus to what the kiosk really accepts; a `copy` glyph added to the icon
      map; works 3/3 incl. the buyer's DB code copied and accepted by verify-personal-code, then a
      return, then refunded and refused; the seller's draft refused, live and accepted, sold and
      refused; no seller code on the buyer's page, no pickup code on the seller's sales; gate PASS
      9/9). Found and fixed first (security, owner told): the seller received the buyer's pickup
      code on three reads (`db878fd`, docs/decisions/personal-code-hidden-from-seller.md, api-audit
      personal-code-exposure).
      **rating-stars: GATED 2026-11-01** (4 checked refs, all Fluent 2 figures at 1568 px: rest,
      rating displays full and compact, pressed with its value, focus; Apple's rating prompt and
      Fluent's "do" figure were viewed and dropped, under the gate's 1000 px; `components/rating/`
      Stars (nearest half, Phosphor's star: a marigold tag-9 body with a tag-8 3:1 edge, pale display
      empties), RatingSummary ("4.8 · 5 reviews", compact "★ 4.8 · 5", "No reviews yet" when the API's
      avgRating is 0), RatingValue (a word per star), RatingInput (five real radios in the choice
      fieldset, 44 px targets, outlined empties, a lighter preview under the pointer, a ring per star,
      "Good · 4 of 5"), RatingSkeleton; works 2/2: every reviewed seller in the DB equal to GET
      /api/reviews, a fresh seller "No reviews yet"; a buyer's post refused while HELD, stopped with no
      star, 4 by the arrows with a comment = one DB row and "4.0 · 1 review", 409 on the same order,
      a second order at 1 = "2.5 · 2 reviews" with two and a half stars, the seller refused 403; gate
      PASS 9/9). All eleven shop elements gated.
      **nav: GATED 2026-11-01** (5 checked refs: M3 navigation bar and its badges, Apple's iPad top
      tab bar and five-tab bar, GOV.UK service navigation; `components/nav/` TopBar (wordmark with the
      locker mark; from 768 text links with a 3 px ink bar on the rule; the balance as the Wallet link,
      the saved heart with its count, the avatar as Profile with name and role at 1024+; Log in / Sign
      up signed out; quiet bars while loading), TabBar (below 768: icon over label, the current one
      filled on a marigold pill; three for a buyer, five for a seller), SiteNav, useSavedCount (GET
      /api/wishlist, re-read on route change and the `unithrift:saved-changed` event), destinations
      and currentKey; Sell and Listings only for SELLER/ADMIN; works 5/5 incl. a buyer's balance equal
      to the API and the DB after a real approved top-up, a saved count following a real save and
      unsave, a seller's role and links from the DB, the phone bar's five 44 px tabs; `npm run compare`
      takes `compareAt` so phone refs sit beside the 390 capture; gate PASS 9/9). Pages keep the
      scrapped `ShopNav` until each is rebuilt.
      **modal: GATED 2026-11-01** (6 checked refs: M3 basic and full-screen dialogs and a confirm over
      content, Apple's iPhone alert and medium sheet, Fluent's alert and scrolling form;
      `components/modal/` Modal (native `<dialog>`, Escape closes unless busy, Tab wraps inside, focus
      returns to the opener, the scrim never closes it), ConfirmDialog (question, consequence, Cancel
      first; halves on a phone, at the right from 768; busy, refused inside), FormDialog (a bottom sheet
      below 768, a dialog from 768, a body that scrolls between a fixed head and actions, FormError for
      field errors), modalErrorMessage; works 4/4: cancel/Escape/scrim write nothing, Pay = one order,
      the item PENDING, the balance down by the order's amount (API = DB), ₱0 refused inside with
      nothing written, the profile form writes users.fullName and the new password logs in, the old
      one 401, no connection keeps the input; gate PASS 9/9 on the third run: the suite step flaked on
      two different older harnesses each time under load, each passing alone).
      **toast: GATED 2026-11-01** (4 checked refs: Fluent 2's intent stack and title+detail+action
      toast, M3's "Undo" and "Retry" snackbars; `components/toast/` showToast / dismissToast (no hook,
      at most three), Toaster (above the tab bar on a phone, bottom right from 768; hidden polite and
      assertive live regions), Toast (tone glyph, ink text, one action, always a close; a failed action
      turns into an error with Retry); works 5/5: Save -> "Saved" -> Undo = one DELETE and the
      wishlist row gone, focus back on Save; the close writes nothing; a cut DELETE keeps the row and
      Retry removes it; a 404 save is an error toast; the timer held by pointer and focus, Escape
      closes; gate PASS 9/9 on the first run). Pages keep `lib/unithrift-toast.ts` until rebuilt.
      **item-card: GATED 2026-11-01** (5 checked refs: eBay item tile gallery/list, save toggle,
      condition, hover; M3 vertical/horizontal card; `components/item-card/` ItemCard tile and row,
      SaveButton + useSave (the heart follows the API's answer, a toast with Undo), ItemCardSkeleton;
      works 5/5: cards = the API's items at its displayPrice, the heart = the wishlist row and a
      reload agrees, a cut save writes nothing and Retry saves, signed out the heart signs in and
      comes back (login now follows a same-origin `next`, `//evil.example` refused), the tile opens
      /item/:id; gate PASS 9/9 on the first run). Next: `components/filter-bar` (refs checked,
      NOTES written).
- [ ] `shop/sprites`, `shop/loading`, `shop/motion` (motion with video or frame-strip
      references and a reduced-motion variant): each gated.
- [~] `shop/pages`: every page, existing and NEW, works and gated; existing pages rebuilt
      with a different layout and new content, before/after captured.
      2026-11-06: every EXISTING shop page (home, auth-login, auth-register, browse, item-id, sell, listings,
      history, wallet, profile, refunds-new, error, not-found) rebuilt, switched to its real route and GATED 9/9;
      `app/(main)` removed. Left: the NEW shop pages in INDEX.

## 5D.4 — Admin: new pages only (owner 2026-11-04; admin is not revamped)

- [ ] Admin's existing pages are untouched and stay green in every gate's full suite (visual,
      functional, typecheck, `next build`); their baselines are never updated to pass a gate.
- [ ] Admin components with no shop equivalent that the new pages need: `components/event-timeline`,
      `photo-compare`, `alert-feed` (two checked references each, gated).
- [ ] `admin/pages` NEW (orders, order-id, user-id, refund-id, locker-id, listing-id, alerts, and
      analytics sales, commissions, refunds, payouts): each with its NEW ENDPOINT API-tested first,
      built from the template (`gate.json` `reuses`), works spec, visual baselines at 390, 768 and
      1440, and a gate. Decide how admin gets the template's components when the first is built.

## 5D.5 — Kiosk, same order (portrait 1080x1920 only; the revamp applies)

- [x] Kiosk items with no shop equivalent (screen-header, keypad, overlay, camera-capture,
      locker-unlock, idle-prompt, qr-code, attract-art, instruction-art, and the kiosk-only motion):
      each with two checked references, works and gated. Everything the shop already has is reused
      at touch scale, not rebuilt (`INDEX.md` rows marked —).
      2026-11-06: qr-code, screen-header, keypad, overlay, camera-capture, locker-unlock, idle-prompt and
      instruction-art and attract-art GATED. Session 6: all seven kiosk-only motion items GATED (screen-transitions,
      attract-loop, code-entry-feedback, unlock-countdown, capture-countdown, success-celebration, idle-warning).
- [ ] `kiosk/pages`: every page, existing and NEW, works and gated (existing pages rebuilt
      with a different layout and new content, before/after captured; built from the template via
      `gate.json` `reuses`), including the open-locker button and its 5 s countdown on the real
      board when it is reachable.

## Definition of done

- [ ] Every row in `design/references/INDEX.md` not marked — is Refs, Built, Works and Gated.
- [ ] Every existing **shop and kiosk** page is rebuilt, not restyled: each has `review/before-*` and
      `review/before-after-*` captures and a `NOTES.md` naming its layout change and its new
      content (`CLAUDE.md` §1.2, G13). Admin's existing pages are deliberately untouched.
- [ ] Nothing from the scrapped design remains in the apps (old classes, components,
      baselines); the full visual suite passes clean three runs in a row.
- [ ] Functional specs (API audit, kiosk flows, shop flows) pass; `next build` for all apps.
- [ ] `docs/PROGRESS.md` updated: this phase complete, next phase named.
