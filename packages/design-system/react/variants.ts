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

/** cubic-bezier arrays, byte-identical to theme.css's --ease-* tokens of the same names. */
export const EASE = {
  outSoft: [0.22, 1, 0.36, 1] as const,
  inOutSoft: [0.65, 0, 0.35, 1] as const,
  /** --ease-enter-emphasized: arrives fast, settles long. */
  enter: [0.05, 0.7, 0.1, 1] as const,
  /** --ease-exit-emphasized: leaves by gathering speed. */
  exit: [0.3, 0, 0.8, 0.15] as const,
};

/** Mirrors route-motion.ts's RouteMotionKind; restated so this file stays import-free. */
type RouteKind = 'top' | 'forward' | 'back' | 'reset';

/**
 * Route transitions, web surface (Phase 5B §5B.6, replacing Phase 3 §3.2's single
 * fade+rise). Functions of the navigation's kind, passed as AnimatePresence `custom` so
 * the LEAVING page knows where the next one is coming from.
 *
 * Only the enter leg got longer (180ms → 320ms). The exit stays 140ms, exactly what it was:
 * `mode="wait"` holds the next page for the exit and nothing else, so that is the only
 * number that bears on Phase 3 §3.5's "never block input", and it did not move. Slides
 * are 24px, small enough to read as direction on a phone without a full-width wipe.
 */
export const pageTransitionVariants = {
  initial: (kind: RouteKind) =>
    kind === 'forward'
      ? { opacity: 0, x: 24 }
      : kind === 'back'
        ? { opacity: 0, x: -24 }
        : { opacity: 0, y: 6, scale: 0.985 },
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.32, ease: EASE.enter, opacity: { duration: 0.2, ease: EASE.outSoft } },
  },
  exit: (kind: RouteKind) => ({
    opacity: 0,
    ...(kind === 'forward' ? { x: -16 } : kind === 'back' ? { x: 16 } : { scale: 0.99 }),
    transition: { duration: 0.14, ease: EASE.exit },
  }),
};

/**
 * Kiosk surface: same kinds, arm's-length magnitudes. A 1080px portrait panel read from a
 * step away needs a bigger, slower move to register as "the next step", and a slight spring
 * on the slide makes the step feel physical, like the locker doors it leads to. Exit stays
 * at DURATION.base (220ms), unchanged from Phase 3 §3.4. `reset` is opacity only: /welcome
 * plays its own scale-in arrival on mount, and two scales stacked read as a stutter.
 */
const kioskSpring = { type: 'spring' as const, duration: 0.55, bounce: 0.14 };

export const kioskPageTransitionVariants = {
  initial: (kind: RouteKind) =>
    kind === 'forward'
      ? { opacity: 0, x: 72, scale: 0.98 }
      : kind === 'back'
        ? { opacity: 0, x: -72, scale: 0.98 }
        : kind === 'reset'
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.97 },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { default: kioskSpring, opacity: { duration: 0.3, ease: EASE.outSoft } },
  },
  exit: (kind: RouteKind) => ({
    opacity: 0,
    ...(kind === 'forward'
      ? { x: -40, scale: 0.98 }
      : kind === 'back'
        ? { x: 40, scale: 0.98 }
        : kind === 'reset'
          ? { scale: 0.97 }
          : { scale: 1.01 }),
    transition: { duration: DURATION.base, ease: EASE.exit },
  }),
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
