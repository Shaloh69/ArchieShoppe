# TEMPLATE-LINKS.md — Real Reference Templates, Mapped to Routes

> **Superseded 2026-10-30.** The design built from these links is scrapped (owner ruling,
> `CLAUDE.md` §0). New references live per item in `design/references/` under the rules in
> `design/references/README.md`. Kept as a list of starting sources only.

Rule from `CLAUDE.md`: **every page needs a named template before implementation starts.**
These are real, currently-live sources (checked August 2026). None of them are beige by
default — that's expected. The job in Phase 1/2 is: pull the *layout and component
structure* from these, then re-skin with the beige token system in `CLAUDE.md` §3. Never
copy a template's own color values — copy its bones (spacing, hierarchy, component
composition, motion patterns) and reskin.

Component libraries you'll draw individual pieces from (not full page templates, but
real, MIT/free, copy-paste-able source):

- **HyperUI** — https://www.hyperui.dev/ — free Tailwind components across Marketing,
  Application and Neobrutalism categories.
  **URL correction (Phase 2, 2026-08-29):** the `/components/ecommerce/*` paths this file
  originally listed all 404. HyperUI reorganised: eCommerce pieces now live under
  `/components/marketing/*`. The ones this project actually uses:
  - https://www.hyperui.dev/components/marketing/product-collections (browse grid + filter patterns)
  - https://www.hyperui.dev/components/marketing/product-cards
  - https://www.hyperui.dev/components/application/stats (admin KPI cards)
  - https://www.hyperui.dev/components/application/tables
  - https://www.hyperui.dev/components/application/empty-states Good for: product cards, cart drawers, pricing
  tiers, stat cards. MIT-licensed, plain HTML/Tailwind you paste and convert to JSX.
- **Preline UI** — https://preline.co/templates/ — free + paid Tailwind blocks and full
  page templates, has dedicated **Commerce** (storefront, marketplace, checkout) and
  **IoT** (connected-device dashboard) categories — the IoT dashboard category is a close
  structural match for the admin locker-monitoring view.
- **Flowbite** — https://flowbite.com/ and https://flowbite.com/blocks/ — 400+ free
  Tailwind blocks, has an official React adapter (`flowbite-react`) so components paste
  in close to production-ready.
- **TailAdmin** — https://tailadmin.com/ — free Tailwind admin dashboard template
  (Next.js + React variants) with 200+ dashboard/table/chart/form components. Use for the
  **admin panel** page family (reports, refunds queue, user management).
- **shadcn/ui** — https://ui.shadcn.com/ — not a theme but a source-you-own component set;
  its **Blocks** library (https://ui.shadcn.com/blocks) has ready dashboard, login, and
  form page layouts you copy directly into the repo (already compatible with the existing
  HeroUI + Tailwind 4 setup per `Analyzation.md` §3).

---

## Route → Template mapping

### `/` — Landing / marketing page
- **Primary structure reference:** Flowbite marketing blocks — hero, feature grid,
  testimonials, footer — https://flowbite.com/blocks/marketing/
- **Tone reference (warm, editorial, not corporate):** Astro/Tailwind "Essential" style
  minimal landing template listed in AdminLTE's 2026 roundup —
  https://adminlte.io/blog/tailwind-landing-page-templates/ (pull the Astro minimal one
  for its restrained typography-led hero, not its colors)
- **What to take:** big trust-building hero (photo of a real UCLM student handing off a
  box, not stock icons), "how it works" 3-step strip, live-stats bar (items listed today,
  active lockers), campus-safety messaging block (this replaces unsafe face-to-face
  Facebook Marketplace deals — say that explicitly, it's the actual value prop per
  `Analyzation.md` §1).

### `/app/browse` — Buyer browse/listing grid
- **Structure reference:** HyperUI "Product Collections" —
  https://www.hyperui.dev/components/marketing/product-collections
  (captured to `design/templates/shop-browse.png`). Take the **"Filtering (Side)"** variant:
  a left filter rail beside a 4-column grid. It is the only variant that leaves room for
  the category chips AND the price range this route needs.
- **Filter/facet pattern reference:** Preline Commerce storefront template —
  https://preline.co/templates/ (Commerce category)
- **What to take:** masonry-ish responsive product grid, condition/category chip filters,
  price range slider, empty-state illustration when a filter returns nothing (don't ship
  a blank page — see Phase 3 for the empty-state animation spec).

### `/app/item/[id]` — Item detail
- **Structure reference:** HyperUI product cards —
  https://www.hyperui.dev/components/marketing/product-cards
- **What to take:** left image gallery / right sticky buy-box layout, seller mini-card,
  "verified by AI on placement" trust badge (ties directly to the CV verification
  pipeline in `Analyzation.md` §10 — make this visible to buyers, it's a real
  differentiator, don't hide the tech).

### `/app/sell` (listing creation flow)
- **Structure reference:** shadcn/ui form blocks — https://ui.shadcn.com/blocks
  (multi-step form pattern)
- **What to take:** stepper (photo upload → details → condition → locker slot pick →
  review), inline validation, drag-drop image upload with live thumbnail preview.

### `/app/wallet` (top-up, balance, transaction ledger)
- **Structure reference:** TailAdmin finance/wallet dashboard views —
  https://tailadmin.com/
- **What to take:** balance hero card, transaction ledger table with type badges
  (top-up/payout/refund), and — since the 2026-09-19 payments ruling — the **manual-payment
  step of an invoice checkout**, not a PayMongo redirect screen: amount due, where to send
  it (GCash name + number), a reference code to quote with a copy button, and an honest
  "a person confirms this, usually within X". Then a short list of the user's own requests
  with their status. See `docs/decisions/manual-payments.md`. (The PayMongo checkout
  redirect confirmation screen returns only if `PAYMENT_MODE=PAYMONGO` does.)

### `/admin/*` — Admin panel (reports, refunds queue, locker fleet, users)
- **Structure reference:** TailAdmin full dashboard template —
  https://tailadmin.com/ (their free Next.js variant matches the stack directly)
- **Secondary reference for the live locker-fleet monitor specifically:** Preline's IoT
  dashboard category (connected-device grid, live status chips, map/zone view) —
  https://preline.co/templates/
- **What to take:** sidebar + topbar shell, KPI card row (from Analyzation.md §5 Reports
  endpoints: sales, commissions, refunds, payouts — build one card per metric that
  endpoint returns), a 6-slot locker status grid mirroring the physical kiosk's S-01…S-06
  layout, refund review queue with the classification score from the Python CV service
  shown inline. The **manual top-up queue** (`/top-ups`, added 2026-09-19) and the cashout
  queue use this same review-queue structure: amount, user, the reference to match, and an
  approve/reject pair behind a confirm dialog that states what approving does to money.

### `/admin/analytics/*` — new analytics pages (orders funnel, verification, inventory)

> **Backend note (Phase 2 §2.1b, done):** all ten report endpoints these pages consume are
> built and tested — `/api/reports/` + `sales`, `commissions`, `refunds`, `payouts`,
> `lockers`, `orders-funnel`, `verification`, `inventory`, `financial-health`, `users`.
> Response shapes are pinned in `qa/tests/api-audit/reports.spec.ts`; read that before
> building a page against one.
See `ADMIN-METRICS.md` for what each page actually shows — these are new pages, not in
the original TailAdmin/Preline reference set, so lean more heavily on component-level
sources than full-page templates:
- **Charts (line/area/bar/histogram):** shadcn/ui Charts (built on Recharts, matches the
  Phase 1 token system directly since it's Tailwind-native) —
  https://ui.shadcn.com/charts — this is the primary chart source for this project;
  don't mix in a second charting library
- **KPI card rows + stat grids:** TailAdmin's dashboard cards —
  https://tailadmin.com/ — reuse the same card component already used on `/admin`
  overview, don't invent a second card style for the analytics pages
- **Heatmap (order volume by hour/day):** no direct free template — build as a small
  custom grid component (7 columns × 24 rows or similar), styled with Phase 1 tokens,
  using `--color-accent` at varying opacity for intensity — a GitHub-contributions-style
  heatmap is the right mental model, not a full charting-library heatmap plugin
- **6-slot utilization grid:** extend the existing live locker-status grid component
  (built for `/admin/lockers`) with a fill-percentage bar per cell rather than building a
  separate chart — see `ADMIN-METRICS.md` §4 for why these should visually read as one
  object
- **Audit log / activity feed (`/admin/activity`):** Preline or Flowbite's timeline/
  activity-feed blocks — https://preline.co/templates/ or
  https://flowbite.com/blocks/ — reverse-chronological list pattern, no chart needed

### `/kiosk/*` — Physical touchscreen kiosk flow (buy pickup, sell drop-off, camera capture)
- **Structure reference (self-checkout touch UI patterns — real, live case studies to
  study, not copy pixel-for-pixel since these are portfolio pieces not open templates):**
  - Self-Checkout Screen study — https://dribbble.com/shots (search "self checkout kiosk
    UI" — e.g. the retail self-checkout concept indexed at dribbble.com/arimbach)
  - Restaurant/library self-service kiosk UI studies —
    https://dribbble.com/sageolivia (Library Self-Checkout Kiosk series) and
    https://dribbble.com/samreen_shahid (Restaurant Self-Service Kiosk UI/UX)
  - Use these for: **large touch targets (min 64px), single-task-per-screen pacing,
    huge readable status text, minimal simultaneous choices.** This is the one route
    family where "beautiful but busy" web-app patterns above must NOT be reused —
    kiosk UI is a different discipline (see `phases/PHASE-4-kiosk-experience.md`).
- **Idle/attract-loop ad screen:** no direct free template — build this custom in Phase 4,
  it's UniThrift-specific (rotating "how it works," featured recent listings, campus
  safety messaging, QR to the web app). Motion spec lives in Phase 4, not lifted from a
  template.

**Phase 2, 2026-09-25:** all of `/welcome`, `/buy/*`, `/sell/*`, `/return` built against
this section's discipline notes (64px targets, single-task pacing) rather than a literal
page template, since none exists for any of them — same as the idle screen above. Full
build notes, real bugs found/fixed, and verification are in
`phases/PHASE-2-page-templates.md`'s own `client/kiosk` checklist entries (the source of
truth for what shipped) and `phases/PHASE-4-kiosk-experience.md` §4.1–4.3 (the discipline
checklist itself, now checked off against real screens instead of describing a target).

### Auth screens (`/login`, `/register`)
- **Structure reference:** shadcn/ui auth blocks — https://ui.shadcn.com/blocks
  (login-01 through login-05 patterns) or Flowbite auth blocks —
  https://flowbite.com/blocks/marketing/ (Authentication section)

### Loading / transition / error screens (all routes)
- No page-level template — these are systemic, spec'd in
  `phases/PHASE-3-animation-motion.md`. Lottie files: browse free CC-licensed loaders at
  https://lottiefiles.com/free-animations/loading (filter to "Free" license before using
  any file — confirm license per-file, LottieFiles has mixed licensing).

**Phase 2, 2026-09-28 — 404 / error boundary / offline state, all three apps:** same "no
page-level template" discipline as this section always specified, extended explicitly to
the two states the original list named ("Loading / transition / error") but never spelled
out by name: 404 (`not-found.tsx`) and the offline/connection-lost state. Built to the
already-established local pattern instead (`error.tsx`'s own centered-card structure,
warm on-brand copy, an icon, always a way back) rather than a new template — no external
source exists for any of the three, same reasoning kiosk's own routes already used in this
file. No `design/templates/*.png` reference captured for any of the six new
files, matching how the kiosk routes above were also handled (no template screenshots
exist for `/welcome`, `/buy/*`, `/sell/*`, `/return` either, for the identical reason).
Full build/verification notes: `phases/PHASE-2-page-templates.md`'s "All three apps"
checklist entry.

---

## Palette reference sources (for reconciling `CLAUDE.md` §3 in Phase 1)

- Coolors beige/terracotta palette generator (start from a seed and adjust) —
  https://coolors.co/ (search "beige terracotta sage")
- Realtimecolors (contrast-checked while you drag) — https://www.realtimecolors.com/
- Radix Colors (for generating full accessible 12-step scales from your 2 accent hues,
  which is what you actually want for hover/active/disabled states rather than
  hand-picking each shade) — https://www.radix-ui.com/colors
