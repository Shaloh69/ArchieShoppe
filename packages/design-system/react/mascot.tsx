'use client';

/**
 * <Mascot /> — Phase 5B §5B.1.
 *
 * A canvas tote bag character: concept + rejected alternatives (a locker-door character,
 * a price tag) are in docs/decisions/phase-5b-mascot-concept.md. Short version: the locker
 * motif is already used three times elsewhere in this system (<AnimatedBackground/>,
 * <BootLoader/>, <LockerUnlockAnimation/>) — a tote bag gives the system a second,
 * complementary product-tied motif instead of a fourth repeat, and it matches CLAUDE.md
 * §0's own brief language ("vintage paper and canvas tote") directly.
 *
 * Purely presentational and stateless about time, same architecture as
 * <LockerUnlockAnimation/> (see that file's own comment on why): it renders whatever
 * `pose` the caller passes and never owns a timer. A caller driving a one-shot "wave" or
 * "celebrate" moment is responsible for switching `pose` back to "idle" itself.
 *
 * CONTINUOUS idle motion (bounce, blink, the price-tag's pendulum sway) is CSS
 * `@keyframes`, not Framer Motion — a real, found-not-assumed bug, not a style
 * preference: `packages/design-system` and each consuming app install framer-motion
 * independently (this repo is deliberately not an npm workspace — see root package.json's
 * own description), and those two copies are NOT deduped by Turbopack the way react/
 * react-dom are (confirmed: `window`-stashed references from each copy are `!==`). A
 * one-shot Framer `animate` target still reaches its value fine through either copy
 * (verified live), but a `repeat: Infinity` keyframe animation sourced from the
 * design-system-local copy never advances past its first frame — found by sampling
 * `getComputedStyle(...).transform` across real frames and seeing it frozen, confirmed
 * against a sibling non-looping animation that DID move, then isolated to the duplicate
 * module instance by exposing each copy's exports on `window` and comparing identity.
 * This almost certainly also affects <LockerUnlockAnimation/>'s own `repeat: Infinity`
 * pulse rings — flagged in docs/decisions/phase-5b-framer-motion-duplicate-instance.md
 * for a real fix rather than silently patched around three times over; fixing the
 * dependency resolution itself touches every app's build and deserves its own careful
 * pass, not a drive-by change bundled into a mascot component.
 *
 * The one-shot "wave" and "celebrate" gestures below ARE Framer Motion — finite keyframe
 * sequences with no `repeat`, the class of animation already proven to work through the
 * duplicated instance, and genuinely the right tool for a multi-step triggered gesture a
 * caller turns on and off via a `pose` prop.
 */

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EASE } from './variants';

export type MascotPose = 'idle' | 'wave' | 'celebrate';

export interface MascotProps {
  pose?: MascotPose;
  /** Accessible label. Omit (default) for a purely decorative placement — most uses. */
  label?: string;
  className?: string;
}

export function Mascot({ pose = 'idle', label, className = '' }: MascotProps) {
  const happy = pose === 'wave' || pose === 'celebrate';

  return (
    <div
      data-mascot={pose}
      className={className}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <style>{STYLES}</style>
      <motion.div
        className="mascot-bounce h-full w-full"
        animate={
          pose === 'celebrate'
            ? { y: [0, -10, 0, -8, 0], scale: [1, 1.06, 1, 1.04, 1] }
            : undefined
        }
        transition={{ duration: 0.9, ease: EASE.outSoft }}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full text-brand-primary-700">
          {/* Price-tag charm — CSS pendulum sway, hangs off the left handle. */}
          <g className="mascot-tag-sway text-accent-soft" style={{ transformOrigin: '34px 44px' }}>
            <line x1="34" y1="44" x2="30" y2="58" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
            <rect
              x="20"
              y="56"
              width="16"
              height="11"
              rx="2.5"
              transform="rotate(-18 28 61)"
              fill="currentColor"
              stroke="#2E2A24"
              strokeWidth="1.5"
            />
            <circle cx="24.5" cy="59.5" r="1.1" transform="rotate(-18 28 61)" fill="#2E2A24" />
          </g>

          {/* Right handle — doubles as the "arm" for the wave gesture (finite, no repeat). */}
          <motion.path
            d="M68 46 C68 26, 84 26, 84 46"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            style={{ transformOrigin: '68px 46px' }}
            animate={pose === 'wave' ? { rotate: [0, -22, 8, -18, 10, -12, 0] } : { rotate: 0 }}
            transition={{ duration: 0.75, ease: EASE.outSoft }}
          />
          {/* Left handle — stays put except a small lift on celebrate. */}
          <motion.path
            d="M36 46 C36 26, 52 26, 52 46"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            style={{ transformOrigin: '36px 46px' }}
            animate={pose === 'celebrate' ? { rotate: [0, 14, 0, 12, 0] } : { rotate: 0 }}
            transition={{ duration: 0.9, ease: EASE.outSoft }}
          />

          {/* Body */}
          <g className="text-brand-primary-500">
            <rect x="24" y="44" width="72" height="62" rx="16" fill="currentColor" />
          </g>
          <path d="M24 60 H96" stroke="#2E2A24" strokeWidth="1.5" opacity="0.15" />

          {/* Face */}
          <Eyes happy={happy} />
          <Mouth happy={happy} />
        </svg>
      </motion.div>
    </div>
  );
}

function Eyes({ happy }: { happy: boolean }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {happy ? (
        <motion.g
          key="happy"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <path d="M44 74 Q48 68 52 74" fill="none" stroke="#2E2A24" strokeWidth="3" strokeLinecap="round" />
          <path d="M68 74 Q72 68 76 74" fill="none" stroke="#2E2A24" strokeWidth="3" strokeLinecap="round" />
        </motion.g>
      ) : (
        <motion.g key="neutral" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <g className="mascot-blink" style={{ transformOrigin: '60px 73px' }}>
            <circle cx="48" cy="73" r="4" fill="#2E2A24" />
            <circle cx="72" cy="73" r="4" fill="#2E2A24" />
          </g>
        </motion.g>
      )}
    </AnimatePresence>
  );
}

function Mouth({ happy }: { happy: boolean }) {
  return (
    <motion.path
      // initial={false}: same fix as this file's own <Eyes/>, same reason. Without it,
      // Framer Motion animates `d` FROM its own default initial state on first mount rather
      // than from the static `d` prop below, which for a path string briefly resolves to
      // nothing valid -- a real, found-not-assumed bug (a transient `d="undefined"` on
      // every <Mascot/> mount, confirmed via a live console listener, self-corrects before
      // any screenshot-level check would catch it, which is why it went unnoticed through
      // every prior §5B.1 verification pass).
      initial={false}
      d={happy ? 'M46 84 Q60 98 74 84' : 'M48 86 Q60 93 72 86'}
      fill="none"
      stroke="#2E2A24"
      strokeWidth="3"
      strokeLinecap="round"
      animate={{ d: happy ? 'M46 84 Q60 98 74 84' : 'M48 86 Q60 93 72 86' }}
      transition={{ duration: 0.2, ease: EASE.outSoft }}
    />
  );
}

/**
 * Freeze mechanism copied exactly from <AnimatedBackground/>'s own established pattern:
 * one rule covers both `prefers-reduced-motion` and QA mode, so the frame a Playwright
 * screenshot captures is exactly the frame a reduced-motion user sees. CSS-driven, so
 * nothing from the framer-motion duplicate-instance issue above touches it.
 */
const STYLES = `
[data-mascot] .mascot-bounce {
  animation: mascot-bounce 2.6s ease-in-out infinite;
}
[data-mascot] .mascot-tag-sway {
  animation: mascot-tag-sway 3.4s ease-in-out infinite;
}
[data-mascot] .mascot-blink {
  animation: mascot-blink 4s ease-in-out infinite;
}

@keyframes mascot-bounce {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-4px); }
}
@keyframes mascot-tag-sway {
  0%, 100% { transform: rotate(-6deg); }
  50%      { transform: rotate(6deg); }
}
@keyframes mascot-blink {
  0%, 92%, 100% { transform: scaleY(1); }
  95%           { transform: scaleY(0.1); }
}

@media (prefers-reduced-motion: reduce) {
  [data-mascot] .mascot-bounce,
  [data-mascot] .mascot-tag-sway,
  [data-mascot] .mascot-blink {
    animation-play-state: paused !important;
    animation-delay: -1s !important;
  }
}
html[data-qa-mode="1"] [data-mascot] .mascot-bounce,
html[data-qa-mode="1"] [data-mascot] .mascot-tag-sway,
html[data-qa-mode="1"] [data-mascot] .mascot-blink {
  animation-play-state: paused !important;
  animation-delay: -1s !important;
}
`;
