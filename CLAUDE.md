# CLAUDE.md — UniThrift Redesign Project Rules

> Claude Code loads this file automatically at the start of every session in this repo.
> Read it in full before touching any code. If context gets long, `/clear` and re-read this
> file rather than trying to hold everything in one window — this file is the source of truth,
> not your memory of a previous session.

## 0. What this project IS

**UniThrift** is a smart-locker second-hand marketplace built for University of Cebu
Lapu-Lapu and Mandaue (UCLM) students. A seller lists an item on a web app, rents a
physical locker slot, and drops the item in. A buyer browses, pays from their wallet
(topped up by GCash and confirmed by an admin — the only way money moves, see §2), gets a
6-character pickup code, and unlocks the assigned locker at a touchscreen kiosk.
Six ESP32-controlled solenoid locks, six USB cameras, and a Python CV pipeline (ResNet50 +
SIFT + SSIM + OCR) verify items on placement and on return-for-refund.

**Design brief for this redesign:** it should feel like a small, trustworthy campus
consignment shop crossed with a modern locker-pickup app (think Amazon Locker meets a
thrifted-goods boutique) — warm, tactile, a little bit "vintage paper and canvas tote,"
not a sterile SaaS dashboard. That feeling is what should drive every animation and
color choice below, not decoration for its own sake.

**Owner ruling, 2026-10-12 — the visual/motion bar across Phases 1-4's existing output is
too bland and needs a real revamp, color tokens held fixed.** Full brief, scope, and
checklist: `phases/PHASE-5B-design-motion-revamp.md`. Summary: an animated mascot, a
genuinely elevated animated background, a proper cinematic idle/promotional "what is this"
screen for the kiosk, an in-system usage tutorial, animated (not just skeleton) loading
screens, and real page-to-page transitions — across every app, not just the kiosk, AND
across every shared COMPONENT, not just pages (modals, nav bars, sidebars, and every other
reused component each get their own found-and-saved template and their own deliberate
revamp decision — see `CLAUDE.md` §1.1 and `phases/PHASE-5B-design-motion-revamp.md`
§5B.1a). The `--color-*` tokens in §3 below are NOT part of this revamp's scope; this is a
motion and richness pass layered on the existing palette, not a re-palette.

**Owner ruling, 2026-10-30 — SUPERSEDES the two above on design: the current design is
scrapped altogether and the whole system gets a new one.** Every page in admin, shop and
kiosk, and every component, element, sprite, loading screen, animation and the theming
itself, is redesigned from scratch. The colour tokens are no longer held fixed: each app's
theming is re-derived from its own references (`design/references/theming/`), still
WCAG AA. All templates captured before this date were deleted: they were screenshots of
gallery/search pages, unusable as references. Plan, order and checklist:
`phases/PHASE-5D-full-redesign.md`; every item and its status: `design/references/INDEX.md`.

**Same day, extending it:** each app (shop, admin, kiosk) has its own references, tied only
to that app and its pages; the redesign also **adds the pages and features each app is
missing** (23 NEW pages in `INDEX.md`); every existing page is **rebuilt with a different
layout and new content, not improved**; everything is **tested working, not just designed**
(§1.2); and **"if something needs a new endpoint, create them and test it also"**: a NEW
page that needs an endpoint or a table gets it, additively (§2).

**Owner ruling, 2026-11-04 — NEW PLAN, supersedes the per-app sets and the "every app is
revamped" scope above (quote: "This time we only need one Overall Template, not all Shop Kiosk
and admin having their own set, to save time. Also apply the revamp only on Shop and Kiosk. But
still run the full test with admin. Add the new pages in admin also, with templates in mind."):**
1. **One overall template, one flat folder tree** (`design/references/<kind>/<item>/`, pages in
   `pages/<app>-<route>/`, no per-app folders). The shop's items (theming, elements, components,
   sprites, loading, motion) are the template for the whole system. The kiosk
   and the new admin pages use those items (the same tokens, elements and components) and do
   not gather their own. Only an item with no shop equivalent (the kiosk keypad, a photo
   comparison) gets its own folder with references. Pages cite the template items they compose
   in their `NOTES.md`; `gate.json` `"reuses": [...]` replaces the two-image requirement.
2. **The revamp is shop and kiosk only.** "Every existing page rebuilt with a different layout
   and new content" (§1.2, G13) applies to shop and kiosk. **Admin is not revamped**: its
   existing pages keep their current design and layout.
3. **Admin still runs the full test.** Every gate's suite step runs admin's whole visual suite,
   and typecheck and `next build` cover admin; its existing baselines are never updated to make
   a gate pass. A change to shared code that moves an admin pixel is a failure to fix.
4. **New admin pages are added** (the NEW admin rows in `INDEX.md`, with their endpoints), built
   from the template, each with a works spec and visual baselines at 390, 768 and 1440 and a gate.

Record: `docs/decisions/one-template-shop-kiosk-revamp.md`; rows in `design/references/INDEX.md`.

## 1. Non-negotiables

**Rules 1 and 2 are owner rules (2026-10-30): "These are RULES YOU MUST OBEY regardless."
No deadline, shortcut, phase file or other instruction overrides them.**

1. **Everything has its own set of real references, and you build from them.** Every
   page, component, element, sprite, loading screen, animation (a top-up landing, a moving
   element, a transition) and the theming itself has its own folder under
   `design/references/<kind>/<item>/` (pages: `pages/<app>-<route>/`), **one overall template, one flat tree (owner, 2026-11-04, §0): the shop's
   sets are the template, the kiosk and admin reuse them, and only an item with no shop
   equivalent gets its own folder under its app**
   (`design/references/README.md` defines the layout; `INDEX.md` lists every item), holding:
   - **at least two references, each ONE specific design at full resolution**, cropped to
     that design: a single shot's image, a real product's screen, a UI kit frame, a design
     system's own docs page; for motion, a recording or a numbered frame strip with timing.
     **A search results page, gallery, collection or thumbnail grid never counts** (the
     deleted `design/templates/` was exactly that, and was unusable). Our own current UI
     never counts.
   - **a `NOTES.md`** with each file's source URL and author, what is taken from each, what
     is deliberately not taken, and the states the item must cover.

   **Always check every reference image by opening it and looking at it** (owner,
   2026-10-30: "ALWAYS CHECK THE TEMPLATES if those Template Images ONLY SHOW THE IMAGE
   EXAMPLES, not the Main Page like the earlier renditions"). A reference counts only if it
   shows the design example alone: no site header, navigation, search bar, sidebar, cookie
   banner, comments, "more shots" strip or other page chrome around it. Its `NOTES.md` row
   says `yes` in the **Checked** column only after it was viewed; `npm run ref` writes
   `NOT YET`, and `npm run gate` fails any item with an unchecked reference. A capture that
   shows the page around the design is deleted and re-cropped, never kept.
   Saved before a line of the item's code is written; the code names its folder in a
   comment (`// Reference: design/references/pages/shop-browse/`). Reused things get their
   own folder, not an incidental appearance in a page's references: a modal used on 20
   shop pages has ONE `components/modal/` set. "I looked at something" with nothing on
   disk does not count.
2. **Every page and component must pass extensive Playwright comparison testing and be
   proven to actually work before it is marked gated.** Items are taken in `INDEX.md` order.
   **Revised by the owner, 2026-11-01:** "you can start on the others even if the current
   one is not done but if it fails the checks you WILL ALWAYS come back and redo it until it
   passes." So the next item may start while the current one's gate is still running, or
   after it failed. A failed item is never left behind: it stays `[ ]` Gated in `INDEX.md`,
   it is listed under **Owed gates** in `docs/PROGRESS.md` with what failed, and it is
   fixed and re-gated until it passes before the sub-phase (and its phase) can be done.
   "Passes" means all of these, with the evidence saved in the item's `review/` folder:
   - **Works, not just looks** (owner, 2026-10-30: "Do tests making sure everything works as
     intended, not just designing but seeing if it actually works"): every action the item
     offers is driven end to end by a Playwright functional spec against the real local API
     and DB, asserting the real outcome (the row in the DB, the balance, the next screen),
     not just that a button rendered: success paths, validation errors, empty and failure
     states, permissions. Anything that drives hardware (lockers, cameras) is also checked
     on the hardware when it is reachable, and says so when it is not. A new endpoint is
     API-tested first (happy path, auth, validation, the money/state invariant it touches)
     before its page is built.
   - **Rebuilt, not restyled** (owner, 2026-10-30: "Refining all pages, NOT improving it:
     different layout, adding new content too"; **shop and kiosk only, admin is not revamped**,
     owner 2026-11-04): every existing shop and kiosk page gets a **different
     layout** (structure, hierarchy, navigation, grouping; the old layout in new colours
     fails) **and new content** it did not have (at least one section or piece of real
     information, from data the API serves or a new endpoint). Proven by
     `review/before-<viewport>.png` (captured before any code) beside the new page, with the
     layout change and the new content written in the page's `NOTES.md`.
   - **Reference comparison**: a Playwright capture of the item placed side by side with
     each of its references (`review/side-by-side-<ref>.png`), read, and a short verdict in
     `NOTES.md` on what matches the references' intent and what deliberately differs.
   - **Visual regression at every viewport it ships at** (shop and admin: 390x844,
     768x1024, 1440x900; kiosk: 1080x1920 portrait only) **and every state** (pages:
     loading, empty, error, populated, plus any flow states; components and elements: each
     variant plus hover, focus-visible, active, disabled), against deterministic data
     (frozen fixtures, QA mode), at a tolerance no looser than `maxDiffPixelRatio: 0.005`.
   - **Stable**: the item's whole visual set passes **3 consecutive runs** with no
     baseline update in between; any baseline change is compared with `HEAD` by changed
     pixels and read before it is kept.
   - **Motion and access**: reduced-motion and QA-freeze captures pass; animations are
     checked frame by frame against their motion reference; keyboard focus order works.
   - **Nothing else broke**: the full visual suite and the functional specs touching the
     item pass, typecheck is clean, and `next build` succeeds for its app.

   Components and elements are gated in isolation (a harness page per app showing every
   variant and state) before any page is gated with them: a page may be built on a
   component whose gate is still owed, but the page is not gated until that component is.
   If a gate fails, the item goes on the owed list and is redone until it passes.
2a. **New UI features and pages follow the references and designs already used** (owner,
   2026-11-08: "when adding new UI features or pages make sure to follow the References and
   Designs we Used … Always add that to the Rules"). Every new page, section, panel or
   control (Phase 5E onwards, any app) is composed from the gated template: the theming tokens
   in `packages/design-system/`, the gated elements and components, and the references under
   `design/references/`, with the look of the gated pages it sits beside. No new visual
   language, no one-off colours, spacing, type or components where a gated one exists. Its
   `NOTES.md` and `gate.json` `"reuses"` name the template items it composes; only a piece with
   no template equivalent gets its own reference folder (rule 1), and it is still drawn in
   the template's style. Admin's NEW pages use the same template; admin's existing pages
   keep their look.
3. **A page is never marked `[x]` done in any phase file unless it has a passing
   Playwright visual-regression check**, not just a screenshot you eyeballed. Phase 5
   built the real mechanism for this (`qa/tests/visual/{shop,admin,kiosk}-visual.spec.ts`,
   run via `npm run test:visual`) — a route with no entry there, or an entry that's
   failing, is not done, full stop. "Looks right to me" was never a completion criterion
   (this bullet originally said so before Phase 5 existed to back it); now there is no
   excuse for skipping the real check. **Reaffirmed as a hard rule, owner, 2026-10-12:
   "Dont Flag a Page Done if it did not pass Playwrite Comparisons."** Add the route to
   the visual suite as part of building the page, not as an afterthought — a page without
   a passing baseline is unfinished work, the same as a page with no template reference.
4. **No phase is "done" without its own checklist in that phase file being fully checked
   off**, tests included. Do not skip ahead to the next phase to avoid a hard problem.
5. **Never touch `main` directly.** Work in `redesign/phase-N-<slug>` branches, one per
   phase, merged only after that phase's checklist passes.
6. **Secrets never get written to any file in this repo.** Tailscale keys, DB passwords,
   Cloudflare tunnel tokens, PayMongo keys all live in `.env` files that are gitignored —
   confirm `.gitignore` covers them before Phase 0 is marked complete.
7. **Real data over invented data.** When you don't know an actual value (a port, a
   hostname, a dependency version), check the repo or ask — never silently assume.

## 2. Tech stack for the redesign layer (additive, not a rewrite of business logic)

Keep: Next.js 15 App Router, Prisma, MySQL, Express/WS server, FastAPI CV service, ESP32
firmware protocol exactly as documented in `Analyzation.md`. **Do not change existing API
contracts, DB schema, or WebSocket message shapes** — what is there keeps its shape, fields
and meaning, so the live clients and the kiosk never break.

**Owner ruling, 2026-10-30: new pages and features may add backend.** "If something needs
a new endpoint, create them and test it also." When a Phase 5D page needs an endpoint, a WS
message or a table that does not exist, build it: **additive only** (new routes, new
optional fields, new tables or nullable columns through a Prisma migration; never a changed
or removed field), recorded in the phase file and `docs/decisions/`, and **API-tested before
its page is built**: happy path, auth/role, validation, and the state or money invariant it
touches (`qa/tests/api-audit/`, plus the endpoint matrix). A migration is applied to the
local DB first and reaches the live DB only through a deploy, after a backup (Phase 6 rules).

**Carve-out — payments (owner ruling, 2026-09-19).** Wallet top-ups are paid by GCash and
approved by an admin in `/top-ups`, not through PayMongo (`PAYMENT_MODE=MANUAL`). The routes,
response fields and admin queue that ruling needed are a deliberate, owner-directed change,
not drift. Full record: `docs/decisions/manual-payments.md`. PayMongo is dormant, not
deleted, and `PAYMENT_MODE=PAYMONGO` brings it back.

**Owner ruling, 2026-10-26: PayMongo is removed completely; money moves only by admin
action.** Top-ups are approved by an admin (`/top-ups`), cashouts are sent by an admin
(`/cashouts`), and `/money` shows cash on hand, what is owed, held, refunded and earned, plus a
books check. No payment provider, no `PAYMENT_MODE`, no webhook. This reverses the 2026-10-22
shared-gateway ruling, which never went live. Full record: `docs/decisions/manual-money-only.md`,
steps: `phases/PHASE-5C-paymongo-gateway.md`.

**Phases 0–5 run against a local/staging database, never production.** Real customer
data, real wallet balances, real pending refunds live in the Aiven MySQL instance behind
the current Render deployment — redesign and template work has no reason to touch it.
Phase 0 sets up a local MySQL (Docker is fine) seeded from a schema dump + the existing
seed script (`Analyzation.md` §13), and every phase through Phase 5 develops against
that. Phase 6 is the only phase that touches the real database, and it does so under its
own backup-first rules — see `phases/PHASE-6-infrastructure-selfhost.md`.

Add:
- **Tailwind CSS 4** (already present) + a new `theme.css` design-token layer (Phase 1)
- **Framer Motion** for React-driven transitions/micro-interactions
- **GSAP + ScrollTrigger** only where Framer Motion is insufficient (complex kiosk
  attract-loop sequences)
- **Lottie (`lottie-react`)** for loading-screen iconography
- **shadcn/ui** primitives (already compatible with HeroUI setup — use shadcn for anything
  HeroUI doesn't already give you cleanly; don't run two competing component systems for
  the same primitive)
- **shadcn/ui Charts (Recharts under the hood)** for every chart on the new admin
  analytics pages (`ADMIN-METRICS.md`) — this is the one and only charting library for
  this project, don't introduce a second one for a single chart type
- **Playwright** (`@playwright/test`) — installed and wired up in Phase 0, step 0.0,
  before any other work happens. It is available for the entire rest of the project, not
  something introduced later: use `npm run screenshot -- <url> <path>` any time you want
  to actually see what a page you just built looks like, in any phase, not only during
  the formal Phase 5 regression suite.
- **Newman (Postman CLI)** or Playwright's `request` fixture for the API audit in Phase 0/7

## 3. Design tokens (starting point — refine visually in Phase 1, don't skip the token step)

> **Superseded for the redesign, owner ruling 2026-10-30:** the palette below is what is
> live today, not a constraint. Phase 5D derives the tokens from
> `design/references/theming/` (one token layer, the overall template since 2026-11-04,
> still WCAG AA, still defined in `packages/design-system/`; the kiosk uses the same tokens at
> touch scale; admin keeps its current look). Until then the values below describe the current code.

```css
/* Base neutrals — beige family */
--color-canvas:      #F5EFE6; /* page background */
--color-canvas-alt:  #EFE6D8; /* section background */
--color-surface:     #FFFDF9; /* cards */
--color-border:      #E2D5C0;

/* Ink */
--color-ink:         #2E2A24;
--color-ink-muted:   #6B6355;

/* Accent — pick ONE primary + one secondary, do not add more without updating this file */
--color-accent:      #A9714A; /* terracotta/rust — CTAs, active states */
--color-accent-soft: #D9B994;
--color-success:     #5C7A4B; /* sage green — locker unlocked, verified */
--color-warning:     #C08A3E; /* amber — pending review, hold expiring */
--color-danger:      #A6432E; /* brick red — errors, denied refund */
--color-info:        #5A7A8C; /* muted teal — admin/system messages */
```

These are a *starting palette*, not final hex values — Phase 1 requires pulling 2–3 real
reference palettes (see `TEMPLATE-LINKS.md`) and reconciling contrast/WCAG AA before
locking `theme.css`.

## 4. File map for this redesign effort

See `FOLDER-STRUCTURE.md` for the full, authoritative layout — documentation, screenshots,
tests, and infra config all have one defined home each. Don't improvise a new location
for anything; check that file first.

```
00-START-HERE.md                  ← read this second, human-facing index
TEMPLATE-LINKS.md                 ← real online template URLs, mapped to routes
ADMIN-METRICS.md                  ← schema-derived admin metrics/views, new endpoints
KICKOFF_PROMPT.md                 ← the literal first prompt to paste into Claude Code
FOLDER-STRUCTURE.md               ← canonical folder/doc/screenshot organization
CLAUDE.md                         ← this file
docs/PROGRESS.md                  ← live state tracker — read this every session, see §6
design/references/                ← every redesign reference, one folder per item (README.md, INDEX.md)
phases/
  PHASE-0-audit.md
  PHASE-1-design-system.md
  PHASE-2-page-templates.md
  PHASE-3-animation-motion.md
  PHASE-4-kiosk-experience.md
  PHASE-5-playwright-visual-qa.md
  PHASE-5B-design-motion-revamp.md  ← added 2026-10-12, owner-directed, runs before Phase 6
  PHASE-5C-paymongo-gateway.md      ← 2026-10-22, owner-directed; since 10-26 "manual money + /money"
  PHASE-5D-full-redesign.md         ← 2026-10-30, owner-directed: the whole design rebuilt from references
  PHASE-6-infrastructure-selfhost.md
  PHASE-7-final-audit-signoff.md
```

Work through phases **in order**. Each phase file states its own goal, steps, and a
checklist. Do not start Phase N+1 until Phase N's checklist is fully checked and committed.
Phase 5B is the one deliberate exception to strict numeric order — inserted between 5 and
6 because the owner directed it take priority over starting Phase 6's infra work.

## 5. Branching & merging (revised for continuous, low-supervision execution)

- One branch per phase: `redesign/phase-N-<slug>`.
- When a phase's full checklist passes (tests included), merge it into a long-lived
  `redesign/integration` branch yourself — this does not require stopping to ask, it is
  the expected default flow that keeps momentum across phases.
- `redesign/integration` is never merged into `main` without one explicit human
  confirmation — that final merge is the one moment in this whole project that always
  waits for a person, since it's the point of actually shipping the new design/infra to
  real users. Everything before that point can and should proceed autonomously.
- Never force-push, never rewrite history on `redesign/integration` or `main`.

## 6. Continuing across context limits (read this before you `/clear`, ever)

An 8-phase project will not fit in one context window cleanly, and Anthropic's own
Claude Code guidance is explicit that quality degrades as context fills
(`code.claude.com/docs/en/best-practices`) — so clearing context partway through is
expected and correct, not a failure. What must never happen is losing the thread when
you do:

1. Before clearing context (or ending a session) for any reason short of the whole
   project being finished, update `docs/PROGRESS.md` — current phase, what's checked off,
   any blocker, and the next concrete step, in enough detail that a version of you with
   zero memory of this session could pick it up correctly.
2. The next session (yours or a fresh one) reads `CLAUDE.md`, then `docs/PROGRESS.md`,
   then the current phase's file, and resumes from "Next concrete step" — it does not
   need to be re-briefed by a human and does not need to re-derive what already happened.
3. This is what makes a single kickoff prompt sufficient to drive the whole project to
   completion (see `KICKOFF_PROMPT.md`) — the continuity lives in `docs/PROGRESS.md`,
   not in one unbroken conversation.
4. **Keep going while there is context; a new session only when it runs out** (owner,
   2026-10-30: "if you have enough context continue, only create a new session unless
   context or conversation is getting too long"). Finishing an item, a sub-phase or a
   piece of work is not a reason to stop and hand off: commit, update `docs/PROGRESS.md`,
   and start the next item in the same session. End the session (phase table +
   continuation prompt, §9) only when the context or the conversation is getting too long
   to work well, when the whole project is done, or on a §7 condition. Keep
   `docs/PROGRESS.md` current after every item regardless, so a cut-off never loses work.

## 7. The ONLY conditions that pause execution and wait for a human

Everything else in this project — moving between phases, merging to
`redesign/integration`, writing files, running tests, fixing bugs found along the way —
proceeds without asking. Stop and explicitly wait for a human response ONLY for:

1. **Anything requiring an interactive human action you cannot perform** — authorizing a
   new device on the Tailscale tailnet (approved in the Tailscale admin console), or
   entering a password somewhere no CLI flag exists for. Note: Cloudflare Tunnel setup no
   longer needs this — this project uses a Quick Tunnel (`cloudflared tunnel --url`),
   which requires no login, no account, and no DNS step (see `phases/PHASE-6-
   infrastructure-selfhost.md` for why, and its real tradeoffs). State exactly what you
   need the human to click/run, then wait.
2. **Any genuinely destructive, hard-to-reverse action** — dropping or truncating any
   table with real data, force-pushing, deleting the production database backup, deleting
   uploaded item images before confirming they're recoverable elsewhere. Propose the
   action and wait for explicit confirmation rather than proceeding.
3. **Any security-relevant finding** — you still fix these immediately (per §1) but you
   also tell the human what you found and fixed; don't silently patch and move on.
4. **Merging `redesign/integration` into `main`** — always, no exceptions (§5).
5. **Genuine architectural ambiguity where guessing wrong is expensive** — e.g. the
   animated background concept choice in Phase 1 is deliberately left as a judgment call;
   make a reasoned choice, document it in `docs/decisions/`, and keep going — that is
   *not* the kind of ambiguity that warrants stopping. Reserve stopping for cases where
   two reasonable interpretations would send hours of work in genuinely different
   directions and the phase file doesn't already resolve it.

If none of the above apply, keep working through the phases without pausing for
check-ins, status updates, or "should I continue" questions — that's the whole point of
this section.

## 8. Working style

- Plan before coding: for anything touching more than one file, write a short plan in your
  response before editing, then execute it.
- Small, verifiable commits. One logical change per commit, message states what + why.
- Run the relevant test/check after every meaningful change, not just at the end of a phase.
- If a phase file's instructions conflict with something you discover in the actual repo,
  the repo wins — flag the conflict, update the phase file, then proceed.
- For anything not covered by §7's stop conditions, use your judgment and keep going —
  that's the entire point of this document existing.

## 9. Claude Code practices and the phase report (standing owner instruction, 2026-09-13)

Working practice lives in `docs/CLAUDE-CODE-PLAYBOOK.md`, adopted from the sibling EcoCharge
project and grounded in this repo's own incidents. `.claude/hooks/unithrift-gates.sh`
restates its sharpest points on every turn. This file still wins on any conflict.

- **Report the phase standings every time, as a table, with the percentage.** End every
  session, and every completed piece of work inside one, by running `npm run phases` and
  pasting the real table it renders — every phase as its own row, plus the TOTAL row's
  overall percentage — not a prose paraphrase of it. **Derive it, never recall it** — this
  project has already reported "8 of ~24 routes done" from memory while the phase file's own
  checklist supported two. Tick the phase file first, honestly: `[x]` only when that phase's
  definition of done is met, `[~]` when built but not yet meeting it, `[!]` when blocked on a
  person. Lead with the BLOCKED items — they are the only rows that need the owner rather
  than more work. Keep it to the table plus a few sentences. (Standing owner instruction,
  reaffirmed 2026-09-25: "Add to the RULES that you will ALWAYS FOLLOW to show a Phase
  Report with percentage In Table Form.")
- **End every session with a ready-to-paste continuation prompt, always** (a session ends only when context runs short, §6.4; finishing an item is not the end of a session) (standing owner
  instruction, 2026-09-25: "always end a prompt for the continuation in every session").
  After the phase-standings table, give one short prompt the owner can paste as the first
  message of the next session: point it at `CLAUDE.md` → `docs/PROGRESS.md` → the current
  phase file (§6's own continuity protocol — don't re-derive status, that file already has
  it), name the actual next concrete step from `docs/PROGRESS.md` rather than a generic
  "continue," and restate that only §7's five conditions pause for a person. This is what
  makes §6's design real in practice: the continuity has to be handed over, not assumed.
- **Verify the output, not the status.** Re-read the file, look at the screenshot, read the
  JSON. A success message is the script describing itself.
- **Measure after one failed guess** at a visual or layout bug (`npm run find-overflow`,
  `npm run screenshot`, a `getComputedStyle` probe) instead of guessing again.

## 10. Use the cheapest Claude model that can do the task (owner rule, 2026-10-30)

Owner: "check the Current Task and prompt the user or maybe automatically switch between AI
models of Claude to Save on Usage only use The Strongest if the Tasks Needs it."

At the start of every task (each `INDEX.md` item, each new owner request) decide which tier
it needs, and say it in one line ("Model: Sonnet is enough for this").

| Tier | Use it for |
|---|---|
| **Haiku** | Mechanical work with no judgment: running `npm run gate` / `phases` / `stable` and reporting the output, lookups, renames, reading logs. |
| **Sonnet** (the default for most Phase 5D work) | Building an item from its filled `NOTES.md`, writing visual and works specs, fixing a failing test, ordinary edits and docs. |
| **Opus / the strongest** | Only when the task needs it: choosing references and a design direction (theming, a page's new layout), new backend that touches money, auth or a migration, security findings, debugging that already failed one measured guess, architecture ambiguity, anything going to the live server. |

What can and cannot switch, honestly:
- **The running session's model cannot be changed by Claude.** Only the owner can, with
  `/model <name>` in Claude Code. When the current model is stronger than the next stretch of
  work needs (or weaker than a task needs), say so in one line with the exact command, then
  keep working (this is a suggestion, not a §7 pause).
- **Subagents can.** A self-contained mechanical or routine chunk (a capture batch, a gate
  run, a bulk spec edit) may be delegated to a subagent with `model: "haiku"` or `"sonnet"`
  without asking (this rule is the owner's request for it). Not worth it for small or
  context-heavy tasks: a subagent starts cold and re-reads what this session already knows.
- The rules in §1 never relax with a cheaper model: references are still opened and checked
  by eye, and the gate still has to pass.
