/**
 * Route-type-aware page motion — Phase 5B §5B.6.
 *
 * Which KIND of navigation just happened decides the transition's shape; the surface (web
 * vs kiosk, see variants.ts) decides its magnitude. Kinds follow Material 3's transition
 * patterns (design/templates/components/page-transition-ref-m3-*.png):
 *
 * - `top`     — between top-level destinations (shop's tab bar, admin's sidebar). M3's own
 *               rule: those screens aren't related, so the motion is a fade-through with no
 *               shared direction. Also the fallback for anything a route map doesn't know.
 * - `forward` — one level deeper in a hierarchy (/browse → /item/[id], a kiosk wizard step).
 *               Slides in from the trailing edge.
 * - `back`    — returning to the screen you drilled in from. The mirror of `forward`.
 * - `reset`   — the kiosk leaving a flow for its attract loop. A plain crossfade, because
 *               /welcome already plays its own arrival on mount.
 *
 * Pure data and a pure function: no framer-motion, no Next.js, so it can be unit-reasoned
 * and reused by tests. Full reasoning: docs/decisions/phase-5b-page-transitions.md.
 */

export type RouteMotionKind = 'top' | 'forward' | 'back' | 'reset';

export interface RouteMotionEntry {
  /** Path prefix: matches the path itself and anything under `prefix/`. */
  prefix: string;
  /** Hierarchy depth. Unmapped paths are level 0. */
  level: number;
  /** Where "back" leads from here: navigating to this prefix counts as `back`, not `top`. */
  parent?: string;
}

export interface RouteMotionMap {
  routes: RouteMotionEntry[];
  /** The surface's resting screen (kiosk `/welcome`); arriving here from inside a flow is `reset`. */
  home?: string;
}

function matches(path: string, prefix: string) {
  return path === prefix || path.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`);
}

/** Longest-prefix match, so `/buy/login` beats `/buy`. */
function entryFor(path: string, map: RouteMotionMap): RouteMotionEntry | undefined {
  let best: RouteMotionEntry | undefined;
  for (const entry of map.routes) {
    if (matches(path, entry.prefix) && (!best || entry.prefix.length > best.prefix.length)) best = entry;
  }
  return best;
}

/**
 * Classify one navigation. `popped` is true when it came from the browser's own back/forward
 * (a popstate), which reads as `back` whenever it climbs the hierarchy, whatever the map says.
 */
export function resolveRouteMotion(
  from: string,
  to: string,
  map: RouteMotionMap | undefined,
  popped = false,
): RouteMotionKind {
  if (!map || from === to) return 'top';
  if (map.home && matches(to, map.home) && !matches(from, map.home)) return 'reset';

  const a = entryFor(from, map);
  const b = entryFor(to, map);
  const fromLevel = a?.level ?? 0;
  const toLevel = b?.level ?? 0;

  if (toLevel > fromLevel) return 'forward';
  if (toLevel < fromLevel) {
    // Climbing is only `back` when it returns where you came from. Jumping from a detail
    // page to an unrelated tab is a top-level move, and should look like one.
    return popped || (a?.parent !== undefined && matches(to, a.parent)) ? 'back' : 'top';
  }
  return 'top';
}
