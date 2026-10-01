# Phase 3 — Lottie sourcing: hand-authored instead of lottiefiles.com

**Date:** 2026-10-01
**Status:** decided, not blocking (CLAUDE.md §7.5 judgment call, documented and moved on)

## What the phase file asked for

`phases/PHASE-3-animation-motion.md` §3.1 and `TEMPLATE-LINKS.md`'s loading-screen section
both point at `https://lottiefiles.com/free-animations/loading`, with an explicit warning:
"filter to 'Free' license before using any file — confirm license per-file, LottieFiles has
mixed licensing, don't assume the whole site is free-use."

## What actually happened

`https://lottiefiles.com/free-animations/loading` and
`https://lottiefiles.com/search?q=shopping+bag` both returned **HTTP 403, "Just a
moment..."** — a Cloudflare bot-detection challenge page, not the real catalogue. Tried
twice, on two different URLs, confirming it's a standing wall rather than a one-off
blip. No animation, no license tag, no download link was ever reachable.

## Decision

Rather than attempt to route around a bot challenge (out of scope for what this project
should be doing, and the kind of thing that could look like evading access controls),
the boot loader (`packages/design-system/react/boot-loader.tsx`) uses a small,
hand-authored Bodymovin/Lottie JSON instead of a sourced file:

- Two shape layers, only `rc` (rounded rect) primitives and opacity/scale keyframes — a
  narrow, well-understood subset of the format, low risk to get wrong, and verifiable
  directly with a Playwright screenshot once wired in (same as everything else in this
  project — build, then actually look).
- Still rendered through `lottie-react`, matching `CLAUDE.md` §2's own library choice.
  The requirement was "use Lottie for loading-screen iconography," not "use a file from
  lottiefiles.com specifically."
- Zero licensing ambiguity by construction — it's original work for this repo, the exact
  property that made sourcing from a mixed-license site risky in the first place.
- Thematically tighter than a generic stock "loading spinner" would have been anyway: a
  locker frame with an item fading in and dwelling and fading back out, reusing the exact
  same keyframe shape (grow-in, hold, shrink-out) and terracotta colour values as
  `<AnimatedBackground />`'s own pulse cells — the loader reads as the same visual
  language as the ambient background, not a bolted-on stock asset.

## If lottiefiles.com becomes reachable later

Nothing here blocks swapping in a sourced file later if the bot wall lifts or a VPN/proxy
makes it reachable in some future session — `boot-loader.tsx` isolates the animation data
as one local constant, so replacing it is a single-file change. Not treated as a reason to
revisit this decision proactively; the hand-authored version is a complete, working
solution, not a placeholder.
