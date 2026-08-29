# Decision: the redesign targets the three split client apps, not `client/web`

**Date:** 2026-08-29
**Phase:** 0 (§0.1 repo audit)
**Status:** Decided, confirmed with the project owner before Phase 0 work began.

## Context

Every phase file and `FOLDER-STRUCTURE.md` was written against the layout in
`Analyzation.md` §16: a single Next.js app at `client/web`, serving `/`, `/login`,
`/app/*`, `/admin/*` and `/kiosk/*` from one route tree.

The repository does not look like that. `client/` contains **four** Next.js apps:

| Directory | `package.json` name | Deployed by `render.yaml`? | Route tree |
|---|---|---|---|
| `client/shop` | `unithrift-shop` | yes → `unithrift-shop` | `/auth/*`, `/(main)/browse`, `/item`, `/sell`, `/wallet`, `/history`, `/listings`, `/profile` |
| `client/admin` | `unithrift-admin` | yes → `unithrift-admin` | `/auth/login`, `/(workspace)/overview`, `/lockers`, `/refunds`, `/reports`, `/users`, `/audit`, `/transactions`, `/cashouts`, `/listings`, `/monitor`, `/settings` |
| `client/kiosk` | `unithrift-kiosk` | yes → `unithrift-kiosk` | `/welcome`, `/buy/*`, `/sell/*` |
| `client/web` | `next-app-template` | **no** | `/`, `/auth/*`, `/app/*`, `/admin/*`, `/kiosk/*`, plus stray `/earl`, `/rhodel`, `/blog`, `/about` |

`client/web` still carries the unmodified HeroUI starter name (`next-app-template`) and
is referenced by no deployment config. The three split apps are what actually ships.

## Decision

**The three split apps are the redesign target.** `client/web` is treated as dead code.

Consequences, applied across the phase files in this commit:

1. Route names in `phases/PHASE-2-page-templates.md` are rewritten to the real routes.
   `/app/browse` → `/browse` (shop), `/admin` → `/overview` (admin), `/kiosk/idle` →
   `/welcome` (kiosk), and so on. The *pages* the phase file asks for are unchanged —
   only their addresses were wrong.
2. The design system (Phase 1) is built **once** as a shared workspace package rather
   than copy-pasted into three `theme.css` files, which would drift within a phase.
   See [[design-system-packaging]].
3. Playwright lives at the repository root, not inside one app, because it must boot and
   screenshot all three. `FOLDER-STRUCTURE.md` is updated accordingly.
4. Phase 6's nginx front door fans out to three Next.js upstreams, not one. The Quick
   Tunnel still only needs to expose nginx, so the single-tunnel design in
   `phases/PHASE-6-infrastructure-selfhost.md` §6.3 survives intact — only the upstream
   count changes.
5. `client/web` is **not** deleted in this phase. Deleting ~50 route files is
   irreversible-ish work with no upside mid-redesign, and it may still hold reference
   markup worth reading while rebuilding. It gets proposed for deletion in Phase 7 once
   nothing references it.

## Rejected alternative

Treating `client/web` as canonical and the split as an abandoned experiment. Rejected
because `render.yaml` is unambiguous about what is deployed, and because the split apps
carry routes (`/cashouts`, `/monitor`, `/transactions`, `/settings`) that `client/web`
has no equivalent for — meaning the split is strictly newer, not a discarded branch.

## Why this was worth stopping for

`CLAUDE.md` §7.5 reserves pausing for ambiguity where "two reasonable interpretations
would send hours of work in genuinely different directions." Phase 2 rebuilds ~24 routes;
building them in the wrong tree would waste all of it. Every other conflict found in the
Phase 0 audit was resolved under §8 ("the repo wins") without pausing.
