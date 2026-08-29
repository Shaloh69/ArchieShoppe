/**
 * QA mode — Phase 0 §0.0 wiring, consumed for real from Phase 1 §1.4 onward.
 *
 * When `NEXT_PUBLIC_QA_MODE=1`, continuously-animating components (the Phase 1
 * `<AnimatedBackground />`, the Phase 4 kiosk attract loop) must freeze to a single
 * deterministic frame rather than merely slowing down. Without this, every
 * `toHaveScreenshot()` diff in Phase 5 is flaky by construction — the page is literally
 * a different image on every run.
 *
 * Wiring it here in Phase 0 means Phase 1 only has to read the flag, and Phase 5 never
 * has to touch Playwright's config to make diffs stable.
 */

export const QA_MODE = process.env.NEXT_PUBLIC_QA_MODE === '1';

/**
 * Spread onto <html> so CSS can freeze animation without every component reading the
 * env var itself:
 *
 *   html[data-qa-mode="1"] *, html[data-qa-mode="1"] *::before {
 *     animation-play-state: paused !important;
 *     transition: none !important;
 *   }
 */
export const qaModeAttributes = QA_MODE ? { 'data-qa-mode': '1' as const } : {};
