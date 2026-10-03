"use client";

/**
 * Phase 3 §3.3 "wallet top-up success" — a brief, on-brand burst, not literal confetti
 * (CLAUDE.md's "vintage paper and canvas tote" brief rules out a generic particle-rain
 * effect — a few warm dots in the real palette read as a gentle flourish, not a party
 * popper). Kept local to the shop app rather than a design-system primitive: only
 * /wallet has a top-up to celebrate, same precedent as the kiosk attract-loop wake
 * overlay (Phase 3 §3.4).
 *
 * Purely presentational and self-contained: the caller mounts it inside
 * <AnimatePresence> and unmounts it on a timer (<1.5s total, per the checklist item).
 * absolute + pointer-events-none so it never sits in front of anything clickable and
 * never blocks the next action, even for the ~1s it's visible.
 */

import { motion } from "framer-motion";
import { EASE } from "@unithrift/design-system/react";

const BURST_DOTS = [
  { x: -46, y: -58, color: "bg-terracotta-400", size: 10, delay: 0 },
  { x: 40, y: -62, color: "bg-sage-500", size: 8, delay: 0.03 },
  { x: -64, y: -8, color: "bg-amber-400", size: 7, delay: 0.06 },
  { x: 60, y: -14, color: "bg-teal-400", size: 9, delay: 0.02 },
  { x: -24, y: -80, color: "bg-amber-500", size: 6, delay: 0.08 },
  { x: 22, y: -84, color: "bg-terracotta-300", size: 7, delay: 0.05 },
] as const;

export function TopUpSuccessBurst() {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
    >
      {BURST_DOTS.map((dot, i) => (
        <motion.span
          key={i}
          className={`absolute rounded-full ${dot.color}`}
          style={{ width: dot.size, height: dot.size }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: dot.x, y: dot.y, opacity: [0, 1, 0], scale: 1 }}
          transition={{ duration: 0.8, delay: dot.delay, ease: EASE.outSoft }}
        />
      ))}
      <motion.div
        className="flex items-center gap-2 rounded-full border border-sage-300 bg-sage-100 px-4 py-2 shadow-sm"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.25, ease: EASE.outSoft }}
      >
        <svg aria-hidden="true" fill="none" height="16" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" width="16" className="text-sage-800">
          <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-sm font-semibold text-sage-800">Added to wallet</span>
      </motion.div>
    </motion.div>
  );
}
