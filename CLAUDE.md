# CLAUDE.md — UniThrift Redesign Project Rules

> Claude Code loads this file automatically at the start of every session in this repo.
> Read it in full before touching any code. If context gets long, `/clear` and re-read this
> file rather than trying to hold everything in one window — this file is the source of truth,
> not your memory of a previous session.

## 0. What this project IS

**UniThrift** is a smart-locker second-hand marketplace built for University of Cebu
Lapu-Lapu and Mandaue (UCLM) students. A seller lists an item on a web app, rents a
physical locker slot, and drops the item in. A buyer browses, pays from their wallet
(topped up by GCash and confirmed by an admin while PayMongo is off — see §2), gets a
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

## 1. Non-negotiables

1. **Every page AND every reusable component has an owning template file, saved, not
   just open.** Before writing a single line of a page's UI, find a real reference
   template for it (see `phases/PHASE-2-page-templates.md` and `TEMPLATE-LINKS.md` for the
   existing page-level ones) and save a real captured image of it into
   `design/templates/<app>-<route>.png` — the per-page home `FOLDER-STRUCTURE.md` already
   defines — before building anything. Name it in your plan AND leave the file on disk;
   "I looked at a template" with nothing saved does not count.

   **This is not page-only.** Cross-cutting UI that appears across many pages — modals,
   the nav bar, sidebars, and every other reusable component (buttons, cards, toasts,
   form fields, the kiosk keypad, etc.) — gets its own template reference too, saved to
   `design/templates/components/<component-name>.png`, same rule, same rigor. A component
   reused on 20 pages gets ONE good template, not 20 page-level ones that happen to
   include it incidentally.

   **Reaffirmed and extended as a hard rule, owner, 2026-10-12: "Always find templates on
   every aspect of the system and save them on a proper folder with the page associated"
   — then, same session, explicitly broadened: "I want a refind of templates not just the
   page but for the Modals, the Nav bar, Side bars and every component too."** Applies to
   everything touched from here forward, including pages/components already marked done
   in earlier phases if they're revisited.
2. **Take a real Playwright screenshot of anything you build, as you build it — not just
   at phase-end.** Playwright is live from Phase 0 onward (§0.0 of that phase file).
   Use it constantly: after wiring a new page, a new animation, a new component variant —
   screenshot it, actually look at the result, then keep going. Waiting until Phase 5 to
   look at your own work for the first time is a mistake, not a shortcut.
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
firmware protocol exactly as documented in `Analyzation.md`. **Do not change API contracts,
DB schema, or WebSocket message shapes** as part of the redesign — this is a front-end and
infra project, not a backend rewrite. If a redesign need genuinely requires a new endpoint
(e.g. a kiosk ad-content endpoint), propose it in the relevant phase file, don't add it
silently.

**Carve-out — payments (owner ruling, 2026-09-19).** Wallet top-ups are paid by GCash and
approved by an admin in `/top-ups`, not through PayMongo (`PAYMENT_MODE=MANUAL`). The routes,
response fields and admin queue that ruling needed are a deliberate, owner-directed change,
not drift. Full record: `docs/decisions/manual-payments.md`. PayMongo is dormant, not
deleted, and `PAYMENT_MODE=PAYMONGO` brings it back.

**Owner ruling, 2026-10-22: PayMongo works "the way we do in EngiRent".** Top-ups go through
EngiRent's shared, stateless gateway on Render (`engirent-pay-live`, live only), confirmed by
polling it, with the manual GCash flow kept as the fallback. The direct PayMongo key and
webhook path are removed. Additive contract changes only, no schema change. Full record:
`docs/decisions/paymongo-shared-gateway.md`, steps: `phases/PHASE-5C-paymongo-gateway.md`.
Going live (`PAYMENT_MODE=PAYMONGO`) moves real money and always waits for the owner's yes.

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
phases/
  PHASE-0-audit.md
  PHASE-1-design-system.md
  PHASE-2-page-templates.md
  PHASE-3-animation-motion.md
  PHASE-4-kiosk-experience.md
  PHASE-5-playwright-visual-qa.md
  PHASE-5B-design-motion-revamp.md  ← added 2026-10-12, owner-directed, runs before Phase 6
  PHASE-5C-paymongo-gateway.md      ← added 2026-10-22, owner-directed, runs before §5B.7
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
- **End every session with a ready-to-paste continuation prompt, always** (standing owner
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
