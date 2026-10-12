'use client';

/**
 * <ResponsiveTable /> — Phase 5B §5B.1a.
 *
 * Collapses admin's and shop's byte-identical `responsive-table.tsx` copies into one
 * shared primitive. Previously each app duplicated a plain `overflow-x-auto` div — admin's
 * copy had already been fixed (HeroUI's own `<ScrollShadow>` applies the className it's
 * given to an INNER element, so `overflow-x-auto` never landed on the box that actually
 * needed to scroll, and wide tables ran off the page edge instead), but shop's copy was
 * never backported and still carried the original bug. One shared component now closes
 * that drift permanently instead of relying on two copies staying in sync by hand.
 *
 * No HeroUI primitive involved here (a plain div, a scroll listener, a ResizeObserver), so
 * none of the `@heroui/*`-provider-context duplicate-module risk that kept `<ConfirmModal/>`
 * per-app applies — safe to centralise.
 *
 * Richness pass: a plain scroll container gives no hint that there's more to the right.
 * Fade-edge affordance (seen on real dashboards, `design/templates/components/dashboard-
 * ref-shadcn-example.png`) makes that visible — two gradient masks that only show on the
 * side that still has unscrolled content, fading to the caller's own surface colour via
 * `--rt-fade-color` so it reads correctly on any surface tone, not just one hardcoded shade.
 */

import * as React from 'react';

export interface ResponsiveTableProps {
  children: React.ReactNode;
  className?: string;
  /**
   * CSS colour the fade masks blend into — pass the surrounding surface's own token if it
   * differs. Defaults to `--color-surface-bg-2`, the card/table surface every real call
   * site in this codebase renders on (checked: admin's `<Table>` instances carry
   * `bg-surface-bg-2` on their own `classNames.base`, shop's sit inside a `bg-surface-bg-2`
   * `<Card>`) — not the page background, which would show a visible colour seam.
   */
  fadeColor?: string;
}

export function ResponsiveTable({ children, className = '', fadeColor = 'var(--color-surface-bg-2)' }: ResponsiveTableProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const measure = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft < maxScroll - 1);
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(el);
    // Tables don't reliably fire a resize when their CONTENT changes (new rows, no
    // dimension change on el itself) — observe the scrolled child too, if there is one.
    if (el.firstElementChild) resizeObserver.observe(el.firstElementChild);
    return () => resizeObserver.disconnect();
  }, [measure]);

  return (
    <div className="relative w-full min-w-0 max-w-full">
      <div
        ref={scrollRef}
        onScroll={measure}
        className={`w-full min-w-0 max-w-full overflow-x-auto pb-1 ${className}`}
      >
        {children}
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-6 transition-opacity duration-200"
        style={{
          opacity: canScrollLeft ? 1 : 0,
          background: `linear-gradient(to right, ${fadeColor}, transparent)`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-6 transition-opacity duration-200"
        style={{
          opacity: canScrollRight ? 1 : 0,
          background: `linear-gradient(to left, ${fadeColor}, transparent)`,
        }}
      />
    </div>
  );
}
