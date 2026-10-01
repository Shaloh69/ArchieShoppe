# Phase 3 — performance check (§3.5)

**Status: not done.** This file exists because the phase file's own Definition of Done
requires it to exist and be honest, not because a real before/after measurement is in it
yet. Real numbers belong here before this checkbox is ever marked `[x]`.

## What the phase asks for

> Run a Lighthouse/perf check after this phase — animations should not drop the app
> below a reasonable CLS/INP score; note results in `docs/reports/phase-3-perf.md`.

## What was attempted this session, and why it didn't finish

A real before/after needs two comparable builds: `redesign/integration` at the commit
Phase 3 started from (`97394e0`), and the current Phase 3 HEAD — both run as **production**
builds (`next build && next start`), not `next dev`. Dev-mode Lighthouse scores are not
representative (unminified bundles, HMR overhead, no code-splitting optimization) and
would make Phase 3 look like it tanked performance even if it didn't — reporting dev-mode
numbers as if they meant something would be worse than reporting nothing.

Set up a `git worktree` at `97394e0` to build the baseline without disturbing the live dev
servers on the real working tree. To skip a slow `npm install` from scratch, tried copying
`client/shop/node_modules` into the worktree instead (the baseline's dependencies are a
strict subset of the current tree's, since nothing was removed this phase, only added —
lottie-react, etc. — so a copy of the newer tree is a superset that still builds the older
code fine). The copy (`cp -r`, ~many thousand small files) ran in the background, stalled
(the destination directory never appeared at all after several minutes), and the copy
process was no longer running when checked — it failed silently rather than just being
slow. Abandoned rather than spending further session time debugging Windows filesystem
copy performance; the worktree was removed cleanly (`git worktree remove`), nothing was
left behind.

## What finishing this actually takes

1. `git worktree add ../archieshoppe-phase3-baseline 97394e0` (or any later
   `redesign/integration` commit that still predates Phase 3).
2. In the worktree: `npm ci` for `client/shop` (and `client/admin`/`client/kiosk` if all
   three are being measured, not just one) — a real install, not a copy, since the copy
   path already failed once. `npm ci` is also simply the correct tool for "reproduce
   exactly what's in package-lock.json," which a manual copy isn't.
3. `npm run build && npm start` in the worktree on a free port (e.g. 3100), same for the
   current branch's `client/shop` on its normal port (3000) — both production builds.
4. `npx lighthouse http://localhost:3100/ --output=json --output-path=baseline.json
   --only-categories=performance,accessibility` and the equivalent against
   `http://localhost:3000/`, for at minimum the shop landing page (now carries
   `<PageTransition>`, `<MotionConfig>`, the boot loader on first load) and one page with
   a Modal (now carries `overlayMotionProps`).
5. Compare Performance score, CLS and INP (or TBT, Lighthouse's lab proxy for it)
   specifically — those are the metrics motion work can actually move. A regression
   worth chasing is specifically in these, not a generic score wobble from machine noise;
   run each twice and take the better of two runs per Lighthouse's own standard practice
   for stable scoring on a shared dev machine.
6. Replace this file's content with the real numbers, before vs. after, once done.

## Not a blocker for anything else in this phase

Nothing else in Phase 3 depends on this number existing — the actual motion work (Phase 3
§3.1-§3.3, all independently verified live with real Playwright checks as each was built,
per `docs/PROGRESS.md`) is unaffected by whether this report is filled in yet. This is
flagged honestly as incomplete rather than silently skipped or filled with invented
numbers, per `CLAUDE.md` §1.7 ("real data over invented data").
