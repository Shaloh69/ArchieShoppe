# §5B.4 — in-system tutorial ("how to use UniThrift")

## Placement — a real investigation, not a guess

Checked what onboarding exists today before designing anything (CLAUDE.md §1's own rule
against inventing scope). Found: **zero**, in either app.

- Shop: grepped for `onboard`/`tutorial`/`walkthrough` across `client/shop` — no hits.
  `app/auth/register/page.tsx` redirects straight to `/auth/login` on success (no welcome
  step, no first-login flow). `/sell` is its own 4-step wizard (`STEPS` + a progress bar),
  but it only explains its own FORM fields — nothing on that page ever says "then go
  physically rent a locker and drop the item off at a kiosk."
- Kiosk: `/welcome`'s attract-loop carousel has a `HowItWorksSlide` (Phase 4 §4.2's
  "How UniThrift Works" 3-step explainer), but it is a PASSIVE slide in a rotating idle
  loop — invisible the instant someone taps BUY or SELL, and never reachable again once
  inside either flow.

The real gap both of these point at is the same one: **neither app ever explains the
web<->kiosk handoff** — list/pay on your phone, then physically go to a locker kiosk to
actually get or drop off the item. That's the one genuinely non-obvious concept a first
timer needs, so it's what both halves of this feature teach, not a generic "here's how
buttons work" tour.

Built two halves, not one shared component:

1. **Shop `<TutorialModal/>`** (`client/shop/components/unithrift/tutorial-modal.tsx`) —
   a personal-device, per-browser experience: auto-opens ONCE for a fresh browser (gated
   on `QA_MODE`, see below), dismissible any time (Skip, or finishing the last step),
   permanently re-openable via a small "?" affordance added to `<ShopNav/>`'s header.
   `localStorage` is the right persistence tier here — shop is mostly used from a
   student's own phone/laptop, not a shared machine.
2. **Kiosk `<HowItWorksOverlay/>`** (`client/kiosk/components/unithrift/how-it-works-
   overlay.tsx`) — kiosk is a SHARED PUBLIC DEVICE. A `localStorage` "seen it" flag would
   be wrong here (the next person in line is a different student) — so this NEVER
   auto-opens, purely an opt-in affordance: a "How it works" button on `/welcome` (opens
   a Buy/Sell chooser first, since intent isn't known yet there) and a "What's this?"
   link on the two flow-entry screens, `/buy/login` and `/sell/code` (pre-set to the
   relevant track, since intent is already known there). Being purely opt-in is also what
   trivially satisfies "don't block a returning user who already knows the system" — a
   student who already knows never has to tap it.

Content for both is grounded in the real pages, not invented (CLAUDE.md §1.7): pickup/
seller codes are the real 6-char `personalCode`/seller-code values
(`client/kiosk/app/buy/confirm/page.tsx`, `app/sell/code/page.tsx` — "Find your
6-character code in the UniThrift app under My Listings" is copied verbatim into the
tutorial content), "Photographed on drop-off" is the existing real badge copy from
`/item/[id]`, never "verified" (CLAUDE.md §G5).

## Template references

`design/templates/components/tutorial-ref-dribbble-onboarding-walkthrough.png` (a real
Dribbble search-results capture — phone-carousel onboarding with step dots and a CTA,
the shape `<TutorialModal/>` follows) and `design/templates/components/tutorial-ref-
dribbble-kiosk-tutorial.png` (a real full-screen touch-kiosk onboarding screen, the shape
`<HowItWorksOverlay/>` follows). Both captured live via a scratch `chromium.launch()`
script (`design/screenshots/_scratch-capture-tutorial-refs.ts`) — the Playwright MCP
browser tool was down again this session (`CONNECT_TIMEOUT`, same class already
documented twice), same already-proven workaround.

## Real bug #1 — a `layoutId` shared transition nested inside a HeroUI `<Modal>` permanently blocks the modal's own exit animation

Found live, not assumed from a clean screenshot. First build of the Buying/Selling
toggle used a Framer `layoutId`-based sliding pill (the same pattern `<ShopNav/>`'s own
desktop/bottom nav indicators already use successfully). Verified end-to-end with a
scratch Playwright script
(`design/screenshots/_scratch-debug-tutorial-close2.ts`/`...-close3.ts`): stepping
through either track to its last step and tapping "Got it" called `finish()` →
`markSeen()` → `onClose()` exactly as expected (confirmed via a temporary console
breadcrumb), the parent's `setTutorialOpen(false)` genuinely ran — and the dialog
**stayed on screen indefinitely** (`opacity:1`, fully interactive, same content) for as
long as the test kept watching (up to 3s past the click). Isolated further: switching
tracks and then switching BACK poisoned the close too, regardless of which track it
ended on — so the bug is the act of ever triggering the `layoutId` shared-element
animation while nested inside the Modal's own `AnimatePresence`-driven exit, not
anything about step count.

Fixed by replacing the `layoutId` pill with a plain CSS `left`/`transition` pill (no
Framer layout-projection node at all) — same visual slide, none of the risk. Re-verified
clean afterward (the exact repro that broke it before now closes correctly).

Flagged, not chased further: `<ShopNav/>`'s own nav-indicator `layoutId`s
(`desktop-nav-pill`, `bottom-nav-indicator`) are NOT inside a Modal's AnimatePresence
tree, so they're a different, already-independently-verified case (Phase 5B §5B.1a's own
13-sampled-frame check) — this isn't a blanket "never use layoutId" finding, it's
specifically "don't nest a layoutId projection node inside a component that itself
animates out via AnimatePresence."

## Real bug #2 — `<Mascot/>`'s `Mouth` sub-component threw a transient `d="undefined"` SVG console error on every mount

Found by capturing real browser console output during the verification above (a `page.on
('console', ...)` listener), not assumed clean from a passing screenshot — the same
"measure, don't just look" discipline this project already applies everywhere else.
Isolated with a `localStorage`-seeded run that skips the tutorial entirely: zero errors
with `<Mascot/>` never mounting, confirming the error's source. A direct DOM scan after
settle found no bad `<path>` in the FINAL render (it self-corrects), meaning this was a
one-frame mount-time glitch, not a persistent one — which is exactly why it went unnoticed
through every prior §5B.1 verification pass (a post-settle screenshot would never catch
it).

Root cause: `Mouth`'s `motion.path` animates its own `d` attribute
(`animate={{ d: ... }}`) with no `initial` prop, so Framer Motion computes an initial
value to animate FROM on first mount rather than starting at the static `d` prop already
given — and for a raw SVG path string that transient computed state briefly resolves to
nothing valid. The SAME file's own `Eyes` component already guards against exactly this
class of bug with `initial={false}` on its `<AnimatePresence>` — `Mouth` just hadn't had
it applied. Fixed with one line (`initial={false}` on the `motion.path`), confirmed via
the same console listener that the error is gone, and separately re-verified the
unrelated idle-freeze mechanism (CSS `@keyframes`, a completely different code path)
still holds: `getComputedStyle` sampled twice 1.8s apart under emulated
`prefers-reduced-motion` is byte-identical (frozen), and under normal conditions two
samples genuinely differ (still animating). This is a real, if minor, pre-existing bug in
a shared component used by all three apps — this session's expanded use of `<Mascot/>`
(now also inside two new tutorial surfaces) is what surfaced it, not what caused it.

Also hid HeroUI `<Modal>`'s own default close (X) button on `<TutorialModal/>` via
`hideCloseButton` — redundant with the modal's own Skip/Back/Next footer, and its default
icon turned out to ALSO throw a console error unrelated to the two bugs above (confirmed
present in `@heroui/modal`'s own compiled bundle, i.e. a third-party library quirk, not
this codebase's code) — flagged here rather than drive-by-patched on the unrelated
`<ConfirmModal/>` instances that also don't hide it.

## Determinism — why the shop tutorial needed a `QA_MODE` gate

The auto-open fires on ANY fresh browser context with no `ut_tutorial_seen` flag — which
describes every single visual-regression test, since `qa/tests/visual/_visual-helpers.ts`
logs in fresh per test deliberately (no shared `storageState`, see that file's own
comment on refresh-token rotation). Without a gate, the modal would have popped up over
literally every shop page's baseline, not just a dedicated test for it — confirmed live:
the first full `npm run test:visual` run after wiring the auto-open showed exactly that
(shop baselines failing at 70-86% pixel difference, screenshots showing the modal
centered over the page).

Fixed by gating the auto-open on the SAME `QA_MODE` flag
(`client/shop/lib/qa-mode.ts`) `<AnimatedBackground/>` already uses to freeze itself for
the suite — reusing the established mechanism rather than inventing a parallel
suppression path. `playwright.config.ts`'s `webServer` entries already boot shop/admin/
kiosk with `NEXT_PUBLIC_QA_MODE=1`; a locally-running `npm run dev` (no QA env) still
auto-opens normally for a real developer/user. Per CLAUDE.md §1.3, components don't get
their own Playwright project, so this doesn't need a dedicated baseline — the fix is
proven by every existing shop page baseline no longer showing the modal.

## Verification

- `tsc --noEmit` clean on shop and kiosk.
- Shop: scratch-verified end to end (`_scratch-verify-tutorial-shop.ts`) — auto-opens on
  a fresh browser, track toggle works, steps advance correctly, "Got it" genuinely closes
  and persists the flag, a reload does NOT re-open it, the manual "?" button still
  reopens it afterward.
- Kiosk: scratch-verified end to end (`_scratch-verify-tutorial-kiosk.ts`) — the
  `/welcome` chooser flow, both tracks' steps, the X close, and the two direct-track
  entry points (`/buy/login`, `/sell/code`) all work; zero console/page errors across the
  whole run.
- `<Mascot/>`'s idle-freeze mechanism re-verified live after the `Mouth` fix (a different
  shared component, used by all three apps) — frozen under reduced-motion, genuinely
  progressing under normal conditions.
- Full `npm run test:visual` (36 tests, all three projects, servers rebooted with
  `NEXT_PUBLIC_QA_MODE=1` via `playwright.config.ts`'s own `webServer` entries rather
  than the plain dev servers already running from this session's own environment
  re-derivation — that distinction is itself the root cause §5B.4 found above) —
  31 passed, 5 failed, every one of the 5 confirmed (by reading the actual diff image,
  not assumed) to be the SAME already-documented pre-existing data-drift class this
  project has flagged repeatedly across prior sessions: `shop item-detail` (a different
  real seeded item with a different review count renders a different page height),
  admin `/users` (real table-row churn from other suites' throwaway accounts), admin
  `/reports` + `/analytics/orders` (real order-date-window drift on live charts), kiosk
  `buy/browse` (different real item content). None are caused by this session's
  changes — zero new baseline updates were needed for `<TutorialModal/>`,
  `<HowItWorksOverlay/>`, or the `<Mascot/>` fix; every route they touch stayed within
  the suite's existing 2% tolerance.
