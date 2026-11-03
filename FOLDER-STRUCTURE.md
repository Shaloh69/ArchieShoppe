# FOLDER-STRUCTURE.md — Canonical Organization for the Redesign Project

This is the single source of truth for where everything lives. If you're about to create
a file and you're not sure where it goes, check here first — don't invent a new top-level
folder or a new naming convention mid-project.

## Top-level layout (new additions to the existing repo from `Analyzation.md` §16)

```
ArchieShoppe/
├── CLAUDE.md                        ← Claude Code auto-loaded rulebook (§0: owner rulings, newest last)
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
│   │   │                              CLAUDE.md §0, §1.1/§1.2. Replaces design/templates/
│   │   │                              (deleted: it held gallery/search page screenshots).
│   │   │
│   │   ONE OVERALL TEMPLATE, ONE FLAT TREE (owner, 2026-11-04;
│   │   docs/decisions/one-template-shop-kiosk-revamp.md). There is no shop/, kiosk/ or admin/
│   │   folder: an item is design/references/<kind>/<item>/ and the app it serves comes from the
│   │   item (below). The shop's items ARE the template.
│   │
│   │   ├── theming/<topic>/       palette, typography, spacing-radius-shadow, iconography, imagery
│   │   ├── elements/<name>/       button, text-input, select, checkbox-radio-switch, chip-badge,
│   │   │                          status-pill, avatar, tooltip, price, code-display, rating-stars;
│   │   │                          kiosk-only: qr-code
│   │   ├── components/<name>/     nav, modal, toast, item-card, filter-bar, tabs-segmented,
│   │   │                          form-layout, stepper, state-block, wallet-balance, ...;
│   │   │                          kiosk-only: screen-header, keypad, overlay, camera-capture,
│   │   │                          locker-unlock, idle-prompt; admin-only: event-timeline,
│   │   │                          photo-compare, alert-feed
│   │   ├── sprites/<name>/        mascot, icon-set, empty-state art, ...;
│   │   │                          kiosk-only: attract-art, instruction-art
│   │   ├── loading/<name>/        boot loader, page loading, skeletons, ...
│   │   ├── motion/<name>/         page transitions, top-up landing, ...; kiosk-only: attract-loop,
│   │   │                          code-entry-feedback, unlock-countdown, capture-countdown,
│   │   │                          success-celebration, idle-warning, screen-transitions
│   │   └── pages/<app>-<route>/   one folder per page, the app as the prefix: shop-browse,
│   │                              shop-item-id, kiosk-welcome, kiosk-buy-item-id, admin-orders.
│   │                              Admin has only its 11 NEW pages here: its existing pages are
│   │                              not revamped and have no folder.
│   │
│   │   Which app an item serves: a page, by its prefix; any other item is the shop template's
│   │   unless its gate.json says "app": "kiosk" or "admin" (kiosk-only and admin-only items).
│   │   The rest follows from that: viewports, the code root client/<app>/, and the specs under
│   │   qa/tests/{visual/redesign,works}/<app>/. `npm run gate -- components/keypad` and the
│   │   older `kiosk/components/keypad` both work.
│   │
│   │   Each item folder: NOTES.md (sources, what is taken, the works check, the verdict),
│   │   gate.json (the gate target, plus "app" for kiosk-only and admin-only items; "reuses": [template item ids] for an item built from
│   │   gated template items, which then needs no ref images), ref-01-<source>.png,
│   │   ref-02-... (motion: .mp4/.gif/frame strip), review/ (gate evidence: current-<vp>.png,
│   │   side-by-side-*.png, before-*.png for a rebuilt page, GATE.md).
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
├── qa/                              ← all cross-app test tooling
│   ├── tests/
│   │   ├── visual/                  ← Playwright visual regression
│   │   │   ├── shop-visual.spec.ts, admin-visual.spec.ts, kiosk-visual.spec.ts
│   │   │   │                          the original suites; THE ADMIN SUITE STAYS IN EVERY GATE (step 7)
│   │   │   └── redesign/<app>/<kind>-<item>.visual.spec.ts
│   │   │                              one per template item (shop today; kiosk and the new
│   │   │                              admin pages as they are built), 390/768/1440 (kiosk 1080x1920)
│   │   ├── works/<app>/<kind>-<item>.works.spec.ts
│   │   │                            ← one per item: drives every action against the real API/DB;
│   │   │                              `_works.ts` holds the accounts, funding and listing helpers
│   │   ├── api-audit/               ← one file per endpoint group (auth, items, wallet, orders,
│   │   │                              lockers, refunds, users, reports, cashouts, reviews,
│   │   │                              wishlist, config); a new endpoint adds its file BEFORE
│   │   │                              the page that needs it
│   │   └── kiosk-*-flow.spec.ts, refunds-flow.spec.ts, *-page-transition.spec.ts, smoke.spec.ts
│   │                                ← functional specs that predate Phase 5D, still run
│   ├── fixtures/                    ← deterministic seed data for visual runs
│   └── scripts/
│       ├── screenshot.ts            ← `npm run screenshot -- <url> [path] [--viewport=WxH --full]`
│       ├── capture-reference.ts     ← `npm run ref`: saves ONE design into an item folder
│       ├── compare.ts               ← `npm run compare -- <kind>/<folder>`: review/ captures
│       ├── gate.ts, stable.ts, _item.ts, _capture.ts ← `npm run gate`: the nine §1.2 checks
│       ├── find-overflow.ts         ← `npm run find-overflow`
│       └── phase-status.ts          ← `npm run phases`: derived phase standings table
│
├── packages/design-system/          ← Phase 1. Tokens/theme live here ONCE and are
│                                       imported by all three apps (the template's one token
│                                       layer). A change here that moves an admin pixel breaks
│                                       admin's regression suite and is a defect.
│
├── client/shop/                     ← DEPLOYED (render.yaml → unithrift-shop). Also the CODE of
│   │                                   the overall template:
│   ├── components/<item>/             one folder per template component or element
│   │                                  (<item>.tsx + <item>.css), each citing
│   │                                  `// Reference: design/references/<kind>/<item>/`
│   ├── harness/                       isolated pages showing every variant and state of an item
│   │   ├── registry.ts                (/harness/<kind>/<item>): what each gate screenshots
│   │   └── theming|elements|components/<item>.tsx   (`?live=<x>` cells hit the real API)
│   └── app/(design-system)/         ← Phase 1's token/component reference page
├── client/admin/                    ← DEPLOYED (render.yaml → unithrift-admin). NOT revamped.
│                                       The new pages take the template's components by copy into
│                                       client/admin/components/ or via packages/design-system
│                                       (decided when the first is built; see
│                                       docs/decisions/one-template-shop-kiosk-revamp.md, point 1).
├── client/kiosk/                    ← DEPLOYED (render.yaml → unithrift-kiosk). Revamped from
│                                       the template at touch scale, portrait 1080x1920.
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
      shared thing happened to appear on: a modal has ONE `components/modal/` folder, which is the
      template for every app (owner, 2026-11-04). There are no per-app folders at all: a kiosk or admin
      item sits in the same kind folder and says "app" in its gate.json; a page carries its app as a prefix.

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
Gate pages/shop-item-id (CLAUDE.md §1.2): functional spec, side-by-sides against
design/references/pages/shop-item-id/ref-01..., then the 3-run visual set
```

Rule: **any time Claude Code is about to `/clear` or a session is about to end without
the whole project being finished, `docs/PROGRESS.md` must be up to date first.** The
very next thing a new session does, even mid-phase, is read `CLAUDE.md` then
`docs/PROGRESS.md`, and resume from "Next concrete step" — not re-read every phase file
from scratch or ask the human what happened last time.
