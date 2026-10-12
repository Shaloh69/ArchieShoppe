'use client';

/**
 * <LockerUnlockAnimation /> — Phase 3 §3.4, "Locker unlock sequence."
 *
 * Replaces the empty placeholder box every kiosk unlock screen previously showed
 * (`<div className="h-44 w-44 ... bg-surface-bg-3" />`, no visual, no real feedback) with
 * a padlock that genuinely reflects backend state rather than a fixed-duration fake.
 *
 * There is no real per-command "relay fired" ack in the ESP32 protocol (`relayUnlock()`
 * in esp32/unithrift_kiosk/include/relay_control.h just pulses and returns) — the only
 * real confirmation signal is the door sensor's own `DOOR_STATE` event, which the server
 * turns into the slot's `status` field. This component is purely presentational: it takes
 * whatever state the caller has derived from real data (see client/kiosk/hooks/
 * use-locker-unlock.ts, which polls the slot for that real transition) and never owns a
 * timer of its own. See docs/decisions/locker-unlock-animation-sync.md for why this is
 * polling-driven rather than a new WebSocket channel.
 *
 * - 'opening': command dispatched, still waiting for the real door-sensor confirmation —
 *   indeterminate radiating rings (we genuinely don't know how long this takes, so an
 *   indeterminate animation is the honest one, not a determinate bar faking a known
 *   duration).
 * - 'confirmed': the door sensor itself reported open. Lock swings open, success colour.
 * - 'unconfirmed': dispatch succeeded and the relay almost certainly fired (it's a local,
 *   near-instant MCU action), but the sensor hasn't confirmed within the poll window —
 *   shown open (that part is true) with a neutral colour and no success claim.
 * - 'failed': the command never reached the board at all (ESP32 disconnected). Lock stays
 *   shut.
 *
 * The "opening" pulse rings are CSS `@keyframes`, not Framer Motion's own `repeat:
 * Infinity` (which is how they were originally written) — a real, found-not-assumed bug,
 * not a style preference. Confirmed frozen live in the Phase 5B §5B.1a session: this
 * package and each consuming app install framer-motion independently (no npm workspace
 * hoisting in this repo), the two copies aren't deduped, and a `repeat: Infinity` Framer
 * keyframe animation sourced from the design-system-local copy never advances past its
 * first resolved frame. Full isolation + this component's own live re-verification:
 * docs/decisions/phase-5b-framer-motion-duplicate-instance.md. Same fix already proven on
 * <Mascot/>'s idle motion: CSS keyframes, same `prefers-reduced-motion`/`data-qa-mode`
 * freeze rule copied verbatim from that component.
 */

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EASE } from './variants';

export type LockerUnlockVisualState = 'opening' | 'confirmed' | 'unconfirmed' | 'failed';

export interface LockerUnlockAnimationProps {
  state: LockerUnlockVisualState;
  className?: string;
}

const PALETTE: Record<
  LockerUnlockVisualState,
  { ring: string; glow: string; bg: string; ink: string }
> = {
  opening: {
    ring: 'border-brand-primary-400/40',
    glow: 'kiosk-glow',
    bg: 'bg-surface-bg-3',
    ink: 'text-brand-primary-400',
  },
  confirmed: {
    ring: 'border-status-success-600/40',
    glow: 'kiosk-glow',
    bg: 'bg-status-success-100',
    ink: 'text-status-success-600',
  },
  unconfirmed: {
    ring: 'border-status-warning-600/40',
    glow: '',
    bg: 'bg-status-warning-100',
    ink: 'text-status-warning-600',
  },
  failed: {
    ring: 'border-status-danger-600/40',
    glow: '',
    bg: 'bg-status-danger-100',
    ink: 'text-status-danger-600',
  },
};

/**
 * Freeze mechanism copied exactly from <Mascot/>'s/<AnimatedBackground/>'s established
 * pattern: one rule covers both `prefers-reduced-motion` and QA mode, so the frame a
 * Playwright screenshot captures is exactly the frame a reduced-motion user sees. Timing
 * (1.8s, opacity 0.55→0, scale 0.72→1.25) matches the original Framer keyframe values
 * exactly — only the mechanism changed, not the design.
 */
const PULSE_STYLES = `
.locker-pulse-ring {
  animation: locker-pulse-ring 1.8s ease-out infinite;
  opacity: 0.55;
  transform: scale(0.72);
}

@keyframes locker-pulse-ring {
  0%   { opacity: 0.55; transform: scale(0.72); }
  100% { opacity: 0;    transform: scale(1.25); }
}

@media (prefers-reduced-motion: reduce) {
  .locker-pulse-ring {
    animation-play-state: paused !important;
    animation-delay: -1s !important;
  }
}
html[data-qa-mode="1"] .locker-pulse-ring {
  animation-play-state: paused !important;
  animation-delay: -1s !important;
}
`;

function PadlockIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
      <motion.path
        d="M20 30V20a12 12 0 0 1 24 0v10"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        style={{ transformOrigin: '20px 30px' }}
        animate={open ? { x: -7, y: -3, rotate: -22 } : { x: 0, y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      />
      <rect
        x="14"
        y="30"
        width="36"
        height="27"
        rx="6"
        className="fill-current"
        opacity="0.16"
        stroke="currentColor"
        strokeWidth="3"
      />
      <circle cx="32" cy="43" r="3.5" className="fill-current" />
    </svg>
  );
}

export function LockerUnlockAnimation({ state, className = '' }: LockerUnlockAnimationProps) {
  const palette = PALETTE[state];
  const open = state === 'confirmed' || state === 'unconfirmed';
  const pulsing = state === 'opening';

  return (
    <div
      data-locker-unlock-animation={state}
      className={`relative mx-auto flex h-44 w-44 items-center justify-center ${className}`}
    >
      <style>{PULSE_STYLES}</style>
      {pulsing &&
        [0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="locker-pulse-ring absolute inset-4 rounded-full border-2 border-brand-primary-400/40"
            style={{ animationDelay: `${i * 0.6}s` }}
          />
        ))}

      <div
        className={`relative flex h-28 w-28 items-center justify-center rounded-full border p-5 ${palette.glow} ${palette.ring} ${palette.bg} ${palette.ink}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {state === 'failed' ? (
            <motion.span
              key="failed"
              className="text-4xl font-semibold"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.25, ease: EASE.outSoft }}
            >
              !
            </motion.span>
          ) : (
            <motion.div
              key="lock"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.25, ease: EASE.outSoft }}
            >
              <PadlockIcon open={open} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
