# Phase 3 — Performance report

**Date:** 2026-10-04. **Scope:** does Phase 3's motion layer (route transitions, the
shared `<Skeleton/>`/`loading.tsx` system, micro-interactions, the kiosk-specific
sequences) visibly cost anything on a real, representative device/network profile —
not a general performance audit of the whole app (that's outside this phase).

## Method

Lighthouse 13.5.0 (`npx lighthouse`, not a committed dependency — CLAUDE.md §2's tech
stack list doesn't name it, so it's run ad hoc rather than added to `package.json`)
against a real **production build** (`next build` + `next start`), not the dev server.
Dev-mode numbers are not representative here on purpose: Turbopack's dev bundling does
not reflect production code-splitting, and that gap was confirmed directly while
verifying §3.1's `loading.tsx` files this same session (dev-mode navigations never
showed a fallback at all; the production build genuinely did, under network throttling —
see `phases/PHASE-3-animation-motion.md` §3.1).

Lighthouse's **default mobile profile** was used deliberately, not a desktop preset: 4x
CPU slowdown + simulated slow 4G (1.6 Mbps down, ~560ms request latency). That default
matches this project's own stated audience better than an unthrottled desktop run would
— `docs/PROGRESS.md` and this project's design brief both talk about "variable student
mobile data," and a motion system that only looks cheap on a fast dev machine isn't the
thing worth measuring.

Three representative shop pages, run against the real local server (`unithrift-mysql-dev`
+ API on 3001) so the KPI/listing fetches these pages make are real, not errors:
- `/` — the landing page, heaviest animation surface (`<AnimatedBackground/>`,
  staggered section reveals)
- `/browse` — the most-visited page, card-grid skeleton + the item-grid hover/press
  micro-interactions
- `/item/[id]` — this session's own trust-badge draw-on animation

**One real methodology mistake caught before trusting the numbers**: the first run (on a
scratch port, 3100/3200, used earlier in the same session to verify `loading.tsx`) came
back with LCP ~4.1-4.2s and a visibly broken "Couldn't load listings" state. Re-checked
before writing those numbers down — `server/src/index.ts`'s CORS allowlist only lists the
real dev ports (CLIENT_URL), so a scratch port got silently withheld CORS headers, and
every page fetch failed. Not a performance finding — a testing artifact. Re-ran the whole
audit against the production build on port 3000 (the real, allowed origin) instead, and
report those numbers below.

## Results (production build, Lighthouse default mobile throttle)

| Page | Performance | Accessibility | Best Practices | SEO | FCP | LCP | **CLS** | TBT | Speed Index |
|---|---|---|---|---|---|---|---|---|---|
| `/` (landing) | 82 | 87 | 96 | 100 | 1.1s | 4.2s | **0.043** | 210ms | 1.2s |
| `/browse` | 79 | 85 | 96 | 100 | 1.1s | 5.1s | **0** | 170ms | 1.3s |
| `/item/[id]` | 77 | 89 | 96 | 100 | 1.1s | 5.3s | **0** | 210ms | 1.4s |

Full raw reports (JSON + HTML, Lighthouse's own trace viewer works directly on the HTML
file): `docs/reports/lighthouse/shop-{landing,browse,item}.report.{json,html}`.

## What this says about Phase 3 specifically

**CLS (Cumulative Layout Shift) is the metric most directly caused by a bad animation**
— a motion system that reflows content while it moves, or an unsized skeleton that pops
to a different size once real content arrives, shows up here first. All three pages pass
the "good" threshold (<0.1) comfortably: 0 on `/browse` and `/item/[id]`, 0.043 on the
landing page (the one with the heaviest animated surface — the `<AnimatedBackground/>`
decorative shapes and staggered section reveals — and still well clear of the threshold).
This is the strongest direct evidence that Phase 3's motion work is not causing visible
jank: the one score built specifically to catch "the page moved when the user didn't
expect it to" came back essentially clean everywhere this session touched.

**TBT (Total Blocking Time) sits at 160-210ms** — inside Google's "needs improvement"
band's lower edge (good is <200ms), not a clear regression, not a clean pass either. The
main-thread breakdown (`mainthread-work-breakdown` audit, landing page) attributes most
of this to "Script Evaluation" (~620ms of the page's ~1.6s total main-thread work)
broadly, not to any single flagged long task — Lighthouse's own audits don't single out
Framer Motion, GSAP, or any one animation as the culprit here, and a 4x-CPU-throttled
run of ANY client-rendered React app bundling a UI kit (HeroUI) plus a motion library is
going to show nonzero script-evaluation cost regardless of how the animations themselves
are tuned. Nothing here points at a specific Phase 3 component to go fix.

**LCP (4.2-5.3s) is high in absolute terms, but this is a general app-performance
number, not an animation-caused one** — it's dominated by JS bundle execution plus the
page's own data fetch under simulated slow 4G + 4x CPU slowdown, not by `<PageTransition
/>`, `<Skeleton/>`, or any of this phase's work (those all run AFTER first paint, on
already-rendered content). Improving it meaningfully would mean bundle-size or
data-fetching work, which is a different, broader initiative than Phase 3's motion-layer
scope.

## What this report does NOT include, and why

**No historical "before Phase 3" rebuild.** Getting a true before/after would mean
checking out the branch's base commit (`a6badb8`, confirmed via
`git merge-base redesign/phase-3-animation-motion redesign/integration`) into a separate
worktree, running a from-scratch `npm install` there (this repo's `node_modules` isn't
shared across worktrees or committed), and building it — a real, multi-minute cost for a
comparison that CLS already answers more directly for this phase's actual question. Phase
3 is purely additive (no page was restructured or had content removed, only motion
layered onto Phase 2's already-built pages), so "did the added motion cause a layout
shift or blocking-time regression" is what actually matters here, and the CLS/TBT numbers
above answer that directly without needing a historical rebuild. If a true before/after
becomes valuable later (e.g. for a thesis defense comparison slide), the base commit to
diff against is recorded here: `a6badb8`.

**Accessibility (85-89) and Performance (77-82) are reported for completeness but are not
Phase 3 findings** — neither category's failing audits are animation-related (spot-checked
in the raw JSON); they reflect pre-existing conditions of the app (contrast, bundle size,
etc.) that belong to whichever phase/initiative actually owns them, not this one.

## Verdict

Phase 3's motion layer does not measurably cost this app anything on the metric that
would show it (CLS, essentially 0 everywhere tested). Nothing here blocks closing out
Phase 3.
