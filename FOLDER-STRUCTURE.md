# FOLDER-STRUCTURE.md — Canonical Organization for the Redesign Project

This is the single source of truth for where everything lives. If you're about to create
a file and you're not sure where it goes, check here first — don't invent a new top-level
folder or a new naming convention mid-project.

## Top-level layout (new additions to the existing repo from `Analyzation.md` §16)

```
ArchieShoppe/
├── CLAUDE.md                        ← Claude Code auto-loaded rulebook
├── 00-START-HERE.md
├── TEMPLATE-LINKS.md
├── ADMIN-METRICS.md                 ← schema-derived admin metrics/views, new endpoints
├── KICKOFF_PROMPT.md
├── FOLDER-STRUCTURE.md              ← this file
├── .claude/
│   ├── settings.json                ← shared: registers the per-turn gates hook
│   ├── settings.local.json          ← personal permissions, not project config
│   └── hooks/unithrift-gates.sh     ← restates the playbook's sharpest rules every turn
│
├── docs/                            ← ALL project documentation lives here, nowhere else
│   ├── PROGRESS.md                  ← live state tracker, see §2 below — critical file
│   ├── CLAUDE-CODE-PLAYBOOK.md      ← working practice under CLAUDE.md, incl. the
│   │                                   phase-standings-every-time rule (§6)
│   ├── ARCHITECTURE.md              ← living copy of system architecture, superset of
│   │                                   Analyzation.md, updated as infra changes (Phase 6/7)
│   ├── DESIGN-SYSTEM.md             ← rendered reference: final tokens, palette, type
│   │                                   scale, component variants (Phase 1 output)
│   ├── decisions/                   ← one short .md per non-obvious decision made along
│   │   │                              the way (e.g. "why AnimatedBackground uses SVG not
│   │   │                              canvas", "why Locker Grid Drift over Paper Grain")
│   │   └── <slug>.md
│   └── reports/                     ← one file per phase deliverable report, named
│       │                              exactly `phase-N-<report-name>.md` — never loose,
│       │                              never duplicated elsewhere
│       ├── phase-0-audit-report.md
│       ├── phase-0-api-audit.md
│       ├── phase-3-perf.md
│       ├── phase-6-runbook.md
│       └── phase-7-final-report.md
│
├── design/                          ← ALL visual reference + captured screenshots
│   ├── references/                  ← COMMITTED. Since 2026-10-30 (owner ruling, Phase 5D):
│   │   │                              the ONLY home for design references, one folder per
│   │   │                              item. Rules: design/references/README.md; every item
│   │   │                              and its status: design/references/INDEX.md;
│   │   │                              CLAUDE.md §1.1/§1.2. Replaces design/templates/
│   │   │                              (deleted: it held gallery/search page screenshots).
│   │   └── shop/  admin/  kiosk/    One complete tree PER APP, nothing shared (owner,
│   │       │                          2026-10-30), each with:
│   │       ├── theming/<topic>/       palette, typography, spacing-radius-shadow, ...
│   │       ├── elements/<name>/       button, text-input, status-pill, code-display, ...
│   │       ├── components/<name>/     nav or sidebar, modal, toast, data-table, keypad, ...
│   │       ├── sprites/<name>/        mascot, icon-set, empty-state-art, ...
│   │       ├── loading/<name>/        boot-loader, page or screen loading, skeletons, ...
│   │       ├── motion/<name>/         transitions, topup-success, unlock-countdown, ...
│   │       └── pages/<route>/         e.g. kiosk/pages/buy-item-id/, shop/pages/home/
│   │           Each item folder: ref-01-<source>.png, ref-02-..., (motion: .mp4/.gif/frames/),
│   │           NOTES.md (sources, what is taken, the works check), review/ (gate evidence).
│   ├── baselines/                   ← COMMITTED. This is Playwright's OWN snapshot
│   │   │                              directory — set as `snapshotDir` in
│   │   │                              playwright.config.ts (see Phase 5). Playwright
│   │   │                              writes and reads these automatically via
│   │   │                              `toHaveScreenshot()`. Do not hand-manage this
│   │   │                              folder — it is machine-owned. Only update via
│   │   │                              `npm run test:visual:update` after human review.
│   │   └── <spec-name>-snapshots/<route-slug>-<project>-<platform>.png
│   ├── screenshots/                 ← NOT committed (gitignored) — this is scratch space
│   │   │                              for the `npm run screenshot` ad-hoc tool used
│   │   │                              constantly during dev (CLAUDE.md §1 non-negotiable
│   │   │                              #2). Auto-organized by date so it doesn't become
│   │   │                              an undifferentiated pile.
│   │   └── YYYY-MM-DD/<route-slug>-<HHmmss>.png
│   └── qa-report/                   ← NOT committed (gitignored) — Playwright's HTML
│                                       reporter output, regenerated on every
│                                       `npm run test:visual` run
│
├── playwright.config.ts             ← NEW, Phase 0 §0.0. Lives at the ROOT, not inside
│                                       one app: there are THREE deployed Next.js apps
│                                       (see docs/decisions/client-app-topology.md) and
│                                       the suite has to boot and screenshot all of them.
├── package.json                     ← NEW, Phase 0 §0.0. Root-level dev tooling only
│                                       (Playwright, tsx). Not a workspace root for the
│                                       apps — each app keeps its own package.json.
├── qa/                              ← NEW, Phase 0 §0.0 — all cross-app test tooling
│   ├── tests/
│   │   ├── smoke.spec.ts            ← NEW, added Phase 0 §0.0
│   │   ├── shop-*.spec.ts           ← NEW, added Phase 5, one file per route group
│   │   ├── admin-*.spec.ts
│   │   ├── kiosk-*.spec.ts
│   │   └── api-audit/               ← NEW, added Phase 0 §0.2 — one file per endpoint
│   │       │                          group matching Analyzation.md §5's own grouping
│   │       ├── auth.spec.ts
│   │       ├── items.spec.ts
│   │       ├── wallet.spec.ts
│   │       ├── orders.spec.ts
│   │       ├── lockers.spec.ts
│   │       ├── refunds.spec.ts
│   │       ├── users.spec.ts
│   │       ├── reports.spec.ts
│   │       ├── cashouts.spec.ts     ← routes found in the Phase 0 audit that
│   │       ├── reviews.spec.ts         Analyzation.md §5 never documented
│   │       ├── wishlist.spec.ts
│   │       ├── config.spec.ts
│   │       └── webhooks.spec.ts
│   ├── fixtures/                    ← NEW, Phase 5 — deterministic seed data for visual
│   │                                   runs, so diffs aren't fighting live data
│   └── scripts/
│       ├── screenshot.ts            ← the `npm run screenshot` tool from Phase 0 §0.0
│       ├── find-overflow.ts         ← `npm run find-overflow` — elements past the viewport
│       └── phase-status.ts          ← `npm run phases` — derived phase standings table
│
├── packages/design-system/          ← NEW, Phase 1. Tokens/theme live here ONCE and are
│                                       imported by all three apps, rather than three
│                                       theme.css copies that drift apart by Phase 3.
│
├── client/shop/                     ← DEPLOYED (render.yaml → unithrift-shop)
│   └── app/(design-system)/         ← NEW, Phase 1's token/component reference page,
│                                       mounted in ONE app, not duplicated in all three
├── client/admin/                    ← DEPLOYED (render.yaml → unithrift-admin)
├── client/kiosk/                    ← DEPLOYED (render.yaml → unithrift-kiosk)
├── client/web/                      ← DEAD. Legacy monolith, still named
│                                       `next-app-template`, deployed by nothing. Not
│                                       touched by this redesign; proposed for deletion
│                                       in Phase 7. See
│                                       docs/decisions/client-app-topology.md
│
├── server/, python_server/, camera_server/, esp32/   ← unchanged structure, per
│                                                          Analyzation.md §16 — this
│                                                          redesign does not restructure
│                                                          these
│
├── infra/dev/                       ← NEW, Phase 0 §0.0b — LOCAL dev only
│   └── docker-compose.dev.yml       ← the local MySQL that phases 0-5 develop against,
│                                       so a fresh session reproduces it instead of
│                                       guessing at ports and credentials. Distinct
│                                       from the Phase 6 production compose below.
│
└── infra/                           ← NEW, added Phase 6
    ├── docker-compose.yml
    ├── nginx/default.conf           ← single reverse-proxy front door (Quick Tunnel
    │                                   only exposes one port, so this fans out to
    │                                   web/api/ws by path — see PHASE-6 §6.3)
    ├── scripts/update-webhook-url.sh ← keeps PayMongo's registered webhook in sync
    │                                    with the Quick Tunnel's hostname, which can
    │                                    change on restart — see PHASE-6 §6.4
    └── backup/                      ← backup scripts + (gitignored) local dump staging
```

## 1. Rules for this structure

- [ ] `docs/` is the ONLY place documentation lives. Never write a `NOTES.md` or a
      `README-redesign.md` off to the side — if it's project documentation, it goes in
      `docs/`, in the right subfolder above. **One exception:** `design/references/**/`
      holds a `README.md`, an `INDEX.md` and a `NOTES.md` per item, because they describe
      the reference images sitting next to them (sources, what is taken), not the project.
- [ ] `design/references/` and `design/baselines/` are **committed to git** — they ARE the
      visual contract this project is built against.
- [ ] `design/screenshots/` and `design/qa-report/` are **gitignored** — they're
      high-volume, disposable, regenerated constantly.
- [ ] Never let Playwright's *default* output locations (`test-results/`,
      `playwright-report/`) silently coexist with this structure — `playwright.config.ts`
      must explicitly redirect `outputDir` to `design/screenshots/test-runs/` and
      `reporter` HTML output to `design/qa-report/`, so there is exactly one place
      screenshots live, not two competing default-vs-custom locations.
- [ ] Naming is consistent everywhere (`design/references/`, `design/baselines/`, test
      names): lowercase, hyphenated, mirrors the URL path; `/buy/item/[id]` →
      `buy-item-id`, `/` → `home`. References are grouped by item, never by the page a
      shared thing happened to appear on: a modal has ONE `<app>/components/modal/` folder per app.

## 2. `docs/PROGRESS.md` — the file that makes "one prompt, runs to completion" possible

This is the most important new file in this update. It exists so Claude Code can clear
its own context mid-project (unavoidable over an 8-phase effort) without losing the
thread, and so it never needs you to manually re-kick-off a new session.

Required structure — Claude Code creates this in Phase 0 §0.0 and updates it after
**every** meaningful unit of work, not just at phase boundaries:

```markdown
# PROGRESS.md

## Current phase
Phase 2 — Page Templates (in progress)

## Completed phases
- [x] Phase 0 — Audit (merged to redesign/integration, commit abc1234)
- [x] Phase 1 — Design System (merged to redesign/integration, commit def5678)

## Current phase checklist status
(paste the live checklist state from the current phase file, checked items marked)

## Known blockers / waiting on human
(empty, or: "Waiting on Tailscale device approval — the new Kiosk PC needs to be
authorized in the Tailscale admin console, cannot proceed with Phase 4/6 hardware join
until that's clicked through")

## Decisions made this session worth remembering
- Chose "Locker Grid Drift" for the animated background (docs/decisions/animated-bg.md)
- ...

## Next concrete step
Gate shop/pages/item-id (CLAUDE.md §1.2): functional spec, side-by-sides against
design/references/shop/pages/item-id/ref-01..., then the 3-run visual set
```

Rule: **any time Claude Code is about to `/clear` or a session is about to end without
the whole project being finished, `docs/PROGRESS.md` must be up to date first.** The
very next thing a new session does, even mid-phase, is read `CLAUDE.md` then
`docs/PROGRESS.md`, and resume from "Next concrete step" — not re-read every phase file
from scratch or ask the human what happened last time.
