# Phase 5B §5B.1 — mascot concept

**Date:** 2026-10-12
**Status:** decided (CLAUDE.md §7.5 judgment call — the phase file explicitly says "consider
something literally tied to the product," doesn't mandate which, and §7.5 itself names this
exact class of decision, by analogy to Phase 1's animated-background concept choice, as one
that documents and moves on rather than stopping for).

## Options considered

The phase file suggests three product-tied directions: a tote bag, a locker, a price tag.

- **A locker-door character** was the first instinct, but this project's visual system
  already spends the locker motif heavily elsewhere — `<AnimatedBackground/>`'s "Locker
  Grid Drift," `<BootLoader/>`'s locker-frame Lottie, `<LockerUnlockAnimation/>`'s padlock.
  A fourth locker-shaped element would be redundant with what's already there, and a metal
  locker reads closer to "industrial/SaaS" than the brief's own "warm, tactile... vintage
  paper and canvas tote" language (`CLAUDE.md` §0).
- **A price tag character** is cute and simple to animate (it's basically a rounded
  rectangle + string) but is the most generic of the three — nothing about it is specific
  to a locker marketplace versus any other shop.
- **A canvas tote bag character** — chosen. It directly embodies the brief's own words
  ("vintage paper and canvas tote") rather than requiring an inference, it reads as warm/
  tactile by construction (fabric, not metal or glass), and it complements rather than
  competes with the existing locker imagery: lockers represent the mechanism, the tote
  represents the person/experience, giving the system two distinct product-tied motifs
  instead of one motif repeated four times.

## The concept

A soft, rounded canvas tote bag, face on the front panel (two dot eyes + a simple mouth
that changes shape for state, same economy-of-shapes approach `<LockerUnlockAnimation/>`'s
padlock already uses), two fabric handles that double as "arms" for simple gestures (a
wave, a bounce-raise on a success moment), and a small hanging price-tag charm (folding in
the third suggested motif as an accessory rather than a competing second mascot). Built
from rounded rects + a couple of paths — the same "narrow, well-understood subset, low risk
to get wrong" principle `docs/decisions/phase-3-lottie-sourcing.md` used for the boot
loader's Lottie, applied here to SVG instead.

Colour: the existing terracotta/rust family (`--color-accent`/`--color-accent-soft`,
`CLAUDE.md` §3) for the fabric, ink for the face — no new token needed for the base
character. If a specific accent (e.g. the price-tag charm) ever needs a hue the current
7-token palette doesn't have, that gets proposed as an addition in a follow-up decision
doc per the phase file's own instruction, not silently added here.

## Build approach: SVG + Framer Motion, not Lottie

The phase file leaves this open ("whichever the concept actually needs"). SVG + Framer
Motion wins here, not Lottie: the mascot needs interaction-driven state (idle vs. wave vs.
celebrate), which Framer Motion's declarative variants handle natively from component
props. Lottie animation data would need either multiple separate exported animations
swapped in and out (fine for the single-state boot loader, awkward for a character with
several triggerable poses) or heavier runtime manipulation of an already-complex JSON by
hand. `lottie-react`'s own API (confirmed during Phase 3) has no concept of named,
independently-triggerable sub-animations within one file — SVG+Framer composes this for
free via normal React props.

## Where it appears (scope for this phase)

Per §5B.1's own instruction not to scatter it reflexively: the kiosk idle screen (§5B.2)
and the tutorial (§5B.4) are the committed placements. Empty states and success moments
are left as a real but separate decision at the point those sections are built, not
pre-committed here.

## Naming

Not giving it a public-facing proper name as part of this decision — the product brand
throughout the app is "UniThrift" (every header, the boot loader's own default label), and
inventing a second character name wasn't asked for. Internally it's `<Mascot/>`
(`packages/design-system/react/mascot.tsx`). If the owner wants to name it later, that's a
one-line label change, not a design change.
