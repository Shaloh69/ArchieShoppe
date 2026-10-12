# Phase 5B §5B.1a — kiosk-connection-guard.tsx / kiosk-idle-guard.tsx / qr-code.tsx

**Date:** 2026-10-12

## `<KioskConnectionGuard/>` — elevated

Already a solid full-screen blocking overlay (spring entrance, pulsing ring, backdrop
blur, honest copy that nothing is lost). The one real gap: a raw 📡 emoji for the icon,
same issue already fixed on `<ConnectionStatusBanner/>` this session. Replaced with the
same wifi-off SVG glyph for visual consistency across every connection-lost surface in the
app. Verified live: `context.setOffline(true)` in a scratch Playwright script, screenshot
confirms the icon renders correctly inside the pulsing ring.

## `<KioskIdleGuard/>` — confirmed already covered, not independently touched

This component renders nothing of its own (`return <>{children}</>`) — its entire job is
the `useIdleTimeout` side effect that calls `logout()` + `router.replace("/welcome")` after
45s. There is no visual surface here to template or revamp.

Checked whether the resulting navigation is itself jarring: kiosk's root
`route-transition.tsx` already wraps every route (including this forced one) in
`<PageTransition variant="kiosk"/>`, so the jump to `/welcome` already gets the same
420ms-in/220ms-out fade+scale treatment as any other kiosk navigation — nothing extra
needed for the transition itself.

Deliberately did NOT add a pre-timeout warning (a "still there?" countdown, a toast before
the kick) — that would be a new UX flow, not a visual elevation of an existing one, and
CLAUDE.md's own non-negotiables rule out adding functionality beyond what a task asks for.
The Phase 4 §4.1 privacy fix this component carries (logout() before the redirect, so the
next person in line can't inherit a stranger's session) is untouched.

## `<QrCode/>` — elevated, framing moved into the component itself

Previously a bare SVG injector with a generic `animate-pulse` loading placeholder; the one
real call site (`kiosk /welcome`'s QR ad slide) did all the visual work itself, wrapping it
in its own ad-hoc `rounded-2xl border bg-white p-4` card. Moved that framing into the
component and added four small corner-bracket accents — the "scan target" presentation
real ticket/boarding-pass QR codes use
(`design/templates/components/qr-ref-dribbble-ticket.png`) — so any future second caller
gets the same treatment for free instead of re-deriving it. The generated SVG now fades in
(one-shot, 200ms) once ready instead of snapping from the pulse placeholder.

Updated the one call site (`kiosk/app/welcome/page.tsx`) to stop double-wrapping.

**Verified live, and a real false alarm caught and resolved along the way, not assumed
away:** an initial capture at the QR slide's position looked badly washed out — heading,
QR pattern, and caption all near-invisible. Investigated rather than assumed broken:
checked the SAME page at slide 1 (t=3s) and found the independently-pulsing BUY/SELL
tiles (`animate-pulse`, unrelated to this component, pre-existing) also looked dim,
pointing at a capture-timing issue rather than a real bug. Found the actual cause by
reading the code, not guessing twice: the slide carousel's `<AnimatePresence mode="wait"/>`
runs a 600ms exit THEN a 600ms enter on every slide change, and the first capture landed
only 1s past the slide boundary — squarely inside that crossfade window. A second capture
with a longer settle buffer and `reducedMotion: 'reduce'` (freezes `animate-pulse` too)
came back fully crisp: clean black-on-white QR with visible corner brackets, legible
heading/caption, vivid BUY/SELL tiles. Not a bug in this session's changes.

## Verification

- `tsc --noEmit` clean on `client/kiosk`.
- `npx playwright test --project=visual-kiosk --grep welcome` — 1 passed, baseline holds.
