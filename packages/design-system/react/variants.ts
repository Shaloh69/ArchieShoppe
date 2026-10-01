/**
 * Shared motion vocabulary — Phase 3.
 *
 * Durations and easings mirror packages/design-system/theme.css's own MOTION block
 * exactly (kept here as plain numbers/arrays, not CSS var() reads, because Framer Motion
 * reads JS values at animate-time, not computed styles). If theme.css's values change,
 * change them here too — there are only two places, by design.
 *
 * These are plain data, not `Variants`-typed objects, so this file has no runtime
 * dependency on `framer-motion` itself — only the components that actually animate
 * (<PageTransition />, etc.) import the library, and they resolve it through whichever
 * app is consuming this package (every app already depends on the same framer-motion
 * version; this package does not duplicate it).
 */

export const DURATION = {
  /** 90ms — button press. */
  instant: 0.09,
  /** 150ms — hover, colour shifts, toast motion. */
  fast: 0.15,
  /** 220ms — modals, drawers. Page transitions use the narrower 150-200ms band below instead. */
  base: 0.22,
  /** 420ms — kiosk, deliberate emphasis. */
  slow: 0.42,
} as const;

/** cubic-bezier arrays, byte-identical to theme.css's --ease-out-soft / --ease-in-out-soft. */
export const EASE = {
  outSoft: [0.22, 1, 0.36, 1] as const,
  inOutSoft: [0.65, 0, 0.35, 1] as const,
};

/**
 * Route transitions (Phase 3 §3.2): "a restrained fade+slight-rise (150-200ms), not a
 * full-page wipe" — the general web app needs to feel fast on variable student mobile
 * data, not just pretty. 180ms sits in the middle of that explicit band.
 */
export const pageTransitionVariants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE.outSoft },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.14, ease: EASE.outSoft },
  },
};

/**
 * Kiosk route transitions (Phase 3 §3.4): kiosk is a single controlled device, so it's
 * allowed to be more expressive than the web app's quick fade+rise above.
 */
export const kioskPageTransitionVariants = {
  initial: { opacity: 0, scale: 0.98 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATION.slow, ease: EASE.outSoft },
  },
  exit: {
    opacity: 0,
    scale: 1.01,
    transition: { duration: DURATION.base, ease: EASE.outSoft },
  },
};

/**
 * Modal/drawer open-close (Phase 3 §3.2): one spring, imported everywhere an overlay
 * opens, so a cart drawer, an item quick-view, and an admin confirm dialog all move the
 * same way. Matches the spring kiosk's toast provider already used (stiffness 420 /
 * damping 32) rather than inventing a second feel.
 */
export const overlayMotionProps = {
  initial: { opacity: 0, y: 12, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.98 },
  transition: { type: 'spring' as const, stiffness: 420, damping: 32 },
};

/**
 * Toast enter-exit (Phase 3 §3.2): the exact motion kiosk's ToastProvider already
 * defined — reused here so shop and admin stop falling back to HeroUI's own default
 * toast animation while kiosk alone looks deliberate.
 */
export const toastMotionProps = {
  initial: { opacity: 0, y: -14, scale: 0.94 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -10, scale: 0.96 },
  transition: { type: 'spring' as const, stiffness: 420, damping: 32 },
};

/**
 * Auto-dismiss timing (Phase 3 §3.2's own example numbers, adopted exactly): 4s default,
 * 6s for anything error-level — long enough to actually read a failure message.
 */
export const TOAST_TIMEOUT = {
  default: 4000,
  error: 6000,
} as const;
