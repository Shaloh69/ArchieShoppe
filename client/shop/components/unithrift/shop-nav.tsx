"use client";

/**
 * <ShopNav/> — Phase 5B §5B.1a.
 *
 * Extracted out of app/(main)/layout.tsx, where ~260 lines of header + bottom-tab-bar
 * markup lived inlined directly in the layout (found in the §5B.0 component inventory,
 * docs/decisions/phase-5b-component-inventory.md). Reused on every page under (main) — the
 * exact "component reused across many pages" case §5B.1a's own template rule targets.
 *
 * Genuinely persistent now, not just visually stable: until this session, (main)/layout.tsx
 * sat entirely inside the app's ROOT-level, pathname-keyed <RouteTransition>, which
 * unmounted and remounted the whole header/bottom-nav on every single navigation (confirmed
 * live with a mount-time id probe). That's also why the bottom nav's own active-tab
 * `layoutId` indicator could never actually slide — a shared-layout animation needs its
 * previous instance to still be in the DOM to interpolate from, and a full remount never
 * allows that overlap. Full root cause + the matching admin-sidebar bug:
 * docs/decisions/phase-5b-page-transition-remount.md. With that fixed (the page transition
 * now scopes to just the routed content, not this component), the active-tab indicators
 * below are real, working shared-layout animations for the first time, not just code that
 * looked like it should work.
 */

import * as React from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { motion, useScroll, useTransform } from "framer-motion";

import { useAuth } from "@/contexts/auth-context";
import { shopNav } from "@/config/navigation";
import { hasTutorialBeenSeen, TutorialModal } from "@/components/unithrift/tutorial-modal";
import { QA_MODE } from "@/lib/qa-mode";

const EASE_OUT_SOFT = [0.22, 1, 0.36, 1] as const;

const ICONS_OUTLINE: Record<string, React.ReactNode> = {
  grid: (
    <svg fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <rect height="7" rx="1.5" width="7" x="3" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="14" />
      <rect height="7" rx="1.5" width="7" x="3" y="14" />
    </svg>
  ),
  plus: (
    <svg fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  clock: (
    <svg fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  ),
  wallet: (
    <svg fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <rect height="14" rx="2" width="20" x="2" y="7" />
      <circle cx="17" cy="14" r="1" fill="currentColor" />
      <path d="M2 10h20" />
    </svg>
  ),
  list: (
    <svg fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <path d="M9 6h12M9 12h12M9 18h12" />
      <circle cx="4" cy="6" r="1.2" fill="currentColor" />
      <circle cx="4" cy="12" r="1.2" fill="currentColor" />
      <circle cx="4" cy="18" r="1.2" fill="currentColor" />
    </svg>
  ),
  person: (
    <svg fill="none" height="20" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  ),
};

const ICONS_FILLED: Record<string, React.ReactNode> = {
  grid: (
    <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
      <rect height="7" rx="1.5" width="7" x="3" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="3" />
      <rect height="7" rx="1.5" width="7" x="14" y="14" />
      <rect height="7" rx="1.5" width="7" x="3" y="14" />
    </svg>
  ),
  plus: (
    <svg fill="none" height="20" viewBox="0 0 24 24" width="20">
      <circle cx="12" cy="12" fill="currentColor" r="9" />
      <path d="M12 8v8M8 12h8" stroke="white" strokeWidth="2" />
    </svg>
  ),
  clock: (
    <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
      <path
        clipRule="evenodd"
        d="M12 3a9 9 0 1 0 0 18A9 9 0 0 0 12 3zm1 5.5a1 1 0 0 0-2 0V12c0 .27.107.52.293.707l3 3a1 1 0 0 0 1.414-1.414L13 11.586V8.5z"
        fillRule="evenodd"
      />
    </svg>
  ),
  wallet: (
    <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
      <rect height="14" rx="2" width="20" x="2" y="7" />
      <circle cx="17" cy="14" fill="white" r="1" />
      <rect fill="white" height="1" rx="0.5" width="20" x="2" y="10" />
    </svg>
  ),
  list: (
    <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
      <rect height="2" rx="1" width="12" x="9" y="5" />
      <rect height="2" rx="1" width="12" x="9" y="11" />
      <rect height="2" rx="1" width="12" x="9" y="17" />
      <circle cx="4" cy="6" r="1.5" />
      <circle cx="4" cy="12" r="1.5" />
      <circle cx="4" cy="18" r="1.5" />
    </svg>
  ),
  person: (
    <svg fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  ),
};

function DesktopNav({ visibleNav, pathname }: { visibleNav: typeof shopNav; pathname: string }) {
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {visibleNav.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <NextLink
            key={item.href}
            className={`relative rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              active ? "text-brand-primary-700" : "text-text-2 hover:text-text-1"
            }`}
            href={item.href}
          >
            {active && (
              <motion.span
                layoutId="desktop-nav-pill"
                className="absolute inset-0 rounded-full bg-brand-primary-100"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            {!active && (
              <span className="absolute inset-0 rounded-full bg-surface-bg-3 opacity-0 transition-opacity hover:opacity-100" />
            )}
            <span className="relative">{item.label}</span>
          </NextLink>
        );
      })}
    </nav>
  );
}

function BottomNav({ visibleNav, pathname }: { visibleNav: typeof shopNav; pathname: string }) {
  return (
    <nav className="bottom-nav md:hidden">
      <div className="mx-auto flex max-w-2xl items-center justify-around px-0.5 py-1">
        {visibleNav.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <NextLink key={item.href} className="relative" href={item.href}>
              <motion.div
                className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-medium ${
                  active ? "text-brand-primary-600" : "text-text-4"
                }`}
                whileTap={{ scale: 0.88 }}
                transition={{ duration: 0.09, ease: EASE_OUT_SOFT }}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-indicator"
                    className="absolute -top-px left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-brand-primary-600"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <motion.span
                  animate={{ scale: active ? 1.1 : 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22 }}
                >
                  {active ? ICONS_FILLED[item.icon] : ICONS_OUTLINE[item.icon]}
                </motion.span>
                <span className={active ? "font-semibold" : ""}>{item.label}</span>
              </motion.div>
            </NextLink>
          );
        })}
      </div>
    </nav>
  );
}

export function ShopNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const [tutorialOpen, setTutorialOpen] = React.useState(false);

  // §5B.4: a real gap found by investigation (docs/decisions/phase-5b-tutorial.md) — this
  // app never explained the web<->kiosk handoff anywhere. Auto-opens once per browser (not
  // per account — a shared library computer shouldn't nag a second student who already saw
  // it logged in as someone else, and a student who clears storage just sees it again,
  // which is the acceptable failure mode for a dismissible, non-blocking tutorial).
  // Gated on QA_MODE the same way <AnimatedBackground/>'s freeze is: every visual-suite
  // route boots with NEXT_PUBLIC_QA_MODE=1 and a fresh, flag-less browser context, so
  // without this every one of this app's existing baselines would suddenly show this modal
  // overlaying the page, not just a dedicated test for it.
  React.useEffect(() => {
    if (!QA_MODE && !hasTutorialBeenSeen()) setTutorialOpen(true);
  }, []);
  // A real, if restrained, scroll response -- the header gains presence (a deeper border,
  // a soft shadow) once there's something to scroll past, instead of sitting at the same
  // flat elevation on every page regardless of content. Clamped to a short 0-40px range so
  // it settles almost immediately rather than tracking the whole scroll position.
  const borderOpacity = useTransform(scrollY, [0, 40], [0, 1]);
  const shadowOpacity = useTransform(scrollY, [0, 40], [0, 0.08]);

  const visibleNav = shopNav.filter((item) => {
    if (item.href === "/sell") return user?.role === "SELLER" || user?.role === "ADMIN";
    return true;
  });

  return (
    <>
      <motion.header
        className="sticky top-0 z-40 bg-surface-bg-1/95 px-4 py-3 backdrop-blur-sm"
        style={{
          borderBottomWidth: "1px",
          borderBottomStyle: "solid",
          borderBottomColor: useTransform(borderOpacity, (v) => `rgba(226, 213, 192, ${v})`),
          boxShadow: useTransform(shadowOpacity, (v) => `0 8px 24px -16px rgba(46, 42, 36, ${v * 2.5})`),
        }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between lg:max-w-6xl">
          <NextLink href="/browse">
            <motion.span
              className="inline-block bg-gradient-to-r from-brand-primary-600 to-brand-primary-500 bg-clip-text text-xl font-extrabold text-transparent"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.15, ease: EASE_OUT_SOFT }}
            >
              UniThrift
            </motion.span>
          </NextLink>

          <DesktopNav pathname={pathname} visibleNav={visibleNav} />

          <div className="flex items-center gap-3 text-sm text-text-2">
            <button
              aria-label="How UniThrift works"
              className="focus-ring flex h-7 w-7 items-center justify-center rounded-full border border-border-subtle text-text-3 transition-colors hover:border-brand-primary-300 hover:text-brand-primary-600"
              onClick={() => setTutorialOpen(true)}
            >
              <svg fill="none" height="14" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="14">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 1.9-2.4 3.5" strokeLinecap="round" />
                <path d="M12 17h.01" strokeLinecap="round" />
              </svg>
            </button>
            {user ? (
              <>
                <span className="hidden font-medium text-text-1 sm:block">{user.fullName}</span>
                <motion.span
                  key={user.walletBalance}
                  className="flex items-center gap-1 rounded-full bg-brand-primary-100 px-3 py-1 text-xs font-semibold text-brand-primary-700"
                  initial={{ scale: 1 }}
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 0.3, ease: EASE_OUT_SOFT }}
                >
                  <span className="text-[10px]">₱</span>
                  {Number(user.walletBalance ?? 0).toFixed(2)}
                </motion.span>
              </>
            ) : (
              <NextLink
                className="rounded-full bg-brand-primary-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-primary-700"
                href="/auth/login"
              >
                Log in
              </NextLink>
            )}
          </div>
        </div>
      </motion.header>

      <BottomNav pathname={pathname} visibleNav={visibleNav} />

      <TutorialModal
        initialTrack={pathname.startsWith("/sell") ? "sell" : "buy"}
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
      />
    </>
  );
}
