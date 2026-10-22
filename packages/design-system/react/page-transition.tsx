'use client';

/**
 * <PageTransition /> — Phase 3 §3.2, made route-aware in Phase 5B §5B.6.
 *
 * Wraps a route group's `{children}` so route changes animate instead of snapping. Keyed by
 * pathname: Next's App Router swaps `children` in place on navigation, so without a key
 * change AnimatePresence has nothing to detect as an exit+enter.
 *
 * §5B.6: the shape of the move now depends on what KIND of navigation it was (route-motion.ts:
 * a fade-through between top-level destinations, a directional slide forward/back through a
 * hierarchy, a plain crossfade for the kiosk's return to its attract loop), passed to both
 * the entering and the leaving page through AnimatePresence's `custom`. Pass `routeMap` to
 * opt in; without one every navigation is `top`. Full reasoning:
 * docs/decisions/phase-5b-page-transitions.md.
 *
 * `mode="wait"` lets the leaving page finish its exit before the next one mounts, rather
 * than overlapping two full-page trees. That's a deliberate ceiling, not an input block:
 * Phase 3 §3.5 forbids a transition blocking interaction, the exit is still 140ms (web) /
 * 220ms (kiosk), and a new key arriving mid-exit cuts the old exit short. Re-verified for
 * §5B.6 by qa/tests/page-transition-rapid-tap.spec.ts and its admin/kiosk siblings.
 *
 * Takes the route key as a prop rather than calling `usePathname()` itself: this package
 * has no dependency on Next.js anywhere else, and keeping it that way means `tsc` doesn't
 * need `next`'s own types resolvable from inside `packages/design-system` (a real
 * `next/navigation` module-not-found only `tsc --noEmit` caught). Each app's own layout
 * calls `usePathname()` and passes the result down.
 */

import * as React from 'react';
import { AnimatePresence, MotionConfig, motion, useIsPresent } from 'framer-motion';
import { pageTransitionVariants, kioskPageTransitionVariants } from './variants';
import { resolveRouteMotion, type RouteMotionKind, type RouteMotionMap } from './route-motion';

export interface PageTransitionProps {
  children: React.ReactNode;
  /** The route's own identity (e.g. `usePathname()`'s return value) — what AnimatePresence keys the exit+enter on. */
  routeKey: string;
  /** `web` (default): small, quick moves. `kiosk`: the larger, slower moves Phase 3 §3.4 allows for a single controlled device. */
  variant?: 'web' | 'kiosk';
  /** The surface's hierarchy, so a navigation can be told apart as top-level, forward, back or reset. */
  routeMap?: RouteMotionMap;
  /**
   * Wraps each route's content, told whether that route is still `present` or leaving.
   * Each app passes its <FrozenRoute/>, which holds Next's router context still while the
   * old page exits. Without it the leaving page re-renders as the NEW route (Next feeds
   * `children` from live router context), so the exit fades out the destination instead.
   */
  frame?: React.ComponentType<{ children: React.ReactNode; present: boolean }>;
}

/**
 * Reads presence here, not in the app: `useIsPresent()` only sees the AnimatePresence of
 * its own framer-motion copy, and this package's copy is not the apps' (see the
 * MotionConfig note below). Called from an app, it would always answer "present".
 */
function PresenceFrame({
  frame: Frame,
  children,
}: {
  frame: NonNullable<PageTransitionProps['frame']>;
  children: React.ReactNode;
}) {
  const present = useIsPresent();
  return <Frame present={present}>{children}</Frame>;
}

export function PageTransition({ children, routeKey, variant = 'web', routeMap, frame }: PageTransitionProps) {
  const variants = variant === 'kiosk' ? kioskPageTransitionVariants : pageTransitionVariants;

  // The browser's own back button (and router.back()) fires popstate before Next re-renders
  // with the new pathname; remember where it went so the render below can call it `back`.
  const poppedTo = React.useRef<string | null>(null);
  React.useEffect(() => {
    const onPop = () => {
      poppedTo.current = window.location.pathname;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Classify on the render that sees the new key (React's "adjust state while rendering"
  // pattern), so the kind is already set when AnimatePresence starts the old page's exit.
  const [motionState, setMotionState] = React.useState<{ key: string; kind: RouteMotionKind; inFlight: boolean }>({
    key: routeKey,
    kind: 'top',
    inFlight: false,
  });
  if (motionState.key !== routeKey) {
    const popped = poppedTo.current === routeKey;
    setMotionState({ key: routeKey, kind: resolveRouteMotion(motionState.key, routeKey, routeMap, popped), inFlight: true });
  }
  React.useEffect(() => {
    poppedTo.current = null;
  }, [routeKey]);

  const { kind, inFlight } = motionState;

  return (
    // Measured, not assumed (§5B.6): every app's <MotionConfig reducedMotion="user"> comes
    // from that app's own framer-motion copy, which this package does not share (see
    // docs/decisions/phase-5b-framer-motion-duplicate-instance.md), so it never reached
    // these motion.divs; under emulated reduced motion the page still moved 8px on every
    // navigation. This MotionConfig comes from the same copy as the motion.div below.
    <MotionConfig reducedMotion="user">
      {/* Clip sideways only while a slide is in flight: a 24px (web) / 72px (kiosk) slide
          would otherwise widen the document and flash a horizontal scrollbar. Not
          permanent, so card shadows and focus rings at the edges stay unclipped. */}
      <div style={inFlight ? { overflowX: 'clip' } : undefined}>
        <AnimatePresence custom={kind} initial={false} mode="wait">
          <motion.div
            key={routeKey}
            animate="animate"
            custom={kind}
            data-page-transition=""
            data-route-key={routeKey}
            data-route-motion={kind}
            exit="exit"
            initial="initial"
            variants={variants}
            onAnimationComplete={(definition) => {
              if (definition === 'animate') {
                setMotionState((s) => (s.key === routeKey ? { ...s, inFlight: false } : s));
              }
            }}
          >
            {frame ? <PresenceFrame frame={frame}>{children}</PresenceFrame> : children}
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
