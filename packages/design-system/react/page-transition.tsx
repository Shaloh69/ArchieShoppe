'use client';

/**
 * <PageTransition /> — Phase 3 §3.2.
 *
 * Wraps a layout's `{children}` so route changes get a restrained fade+slight-rise
 * instead of an instant snap. Keyed by pathname: Next's App Router swaps `children` in
 * place on navigation, so without a key change AnimatePresence has nothing to detect as
 * an exit+enter — it would just see one node's content silently change.
 *
 * `mode="wait"` lets the leaving page finish its ~140ms exit before the next one mounts,
 * rather than overlapping two full-page trees (which looks fine for a small card but
 * produces real layout fighting for a whole page). That's a deliberate ceiling, not an
 * input block: Phase 3 §3.5 forbids a transition blocking interaction, and 140ms is well
 * under the threshold where a tap-through would read as the app ignoring input.
 */

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { pageTransitionVariants, kioskPageTransitionVariants } from './variants';

export interface PageTransitionProps {
  children: React.ReactNode;
  /** `web` (default): quick fade+rise. `kiosk`: the heavier, more expressive variant Phase 3 §3.4 allows for a single controlled device. */
  variant?: 'web' | 'kiosk';
}

export function PageTransition({ children, variant = 'web' }: PageTransitionProps) {
  const pathname = usePathname();
  const variants = variant === 'kiosk' ? kioskPageTransitionVariants : pageTransitionVariants;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={variants}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
