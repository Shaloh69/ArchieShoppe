'use client';

/**
 * <ConnectionStatusBanner /> — Phase 5B §5B.1a.
 *
 * Collapses admin's and shop's byte-identical `connection-status-banner.tsx` +
 * `use-connection-status.ts` pairs into one shared primitive. The only per-app variable
 * was `API_BASE` (each app's own `NEXT_PUBLIC_API_URL` read via its own `lib/api-client`),
 * so that's now a prop instead of an inlined import — everything else was already
 * identical. Safe to centralise: the only external dependency is `framer-motion`'s
 * `AnimatePresence`/`motion.div`, used as a one-shot enter/exit on a boolean flip, the same
 * proven-safe class as `<Mascot/>`'s finite "wave"/"celebrate" gestures — not the
 * `repeat: Infinity` pattern that broke under framer-motion's duplicate-module-instance
 * issue (`docs/decisions/phase-5b-framer-motion-duplicate-instance.md`). No HeroUI
 * primitive is involved, so none of `<ConfirmModal/>`'s provider-context risk applies.
 */

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const POLL_INTERVAL_MS = 15_000;
const FETCH_TIMEOUT_MS = 5_000;
const FAILURES_BEFORE_OFFLINE = 2;

function useConnectionStatus(apiBase: string): boolean {
  const [online, setOnline] = React.useState(true);
  const failuresRef = React.useRef(0);

  React.useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout>;

    async function check() {
      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(`${apiBase}/api/health`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!cancelled) {
          if (res.ok) {
            failuresRef.current = 0;
            setOnline(true);
          } else {
            failuresRef.current += 1;
            if (failuresRef.current >= FAILURES_BEFORE_OFFLINE) setOnline(false);
          }
        }
      } catch {
        if (!cancelled) {
          failuresRef.current += 1;
          if (failuresRef.current >= FAILURES_BEFORE_OFFLINE) setOnline(false);
        }
      } finally {
        clearTimeout(abortTimer);
        if (!cancelled) pollTimer = setTimeout(check, POLL_INTERVAL_MS);
      }
    }

    function handleBrowserOffline() {
      failuresRef.current = FAILURES_BEFORE_OFFLINE;
      setOnline(false);
    }
    function handleBrowserOnline() {
      failuresRef.current = 0;
      check();
    }

    window.addEventListener('offline', handleBrowserOffline);
    window.addEventListener('online', handleBrowserOnline);
    check();

    return () => {
      cancelled = true;
      clearTimeout(pollTimer);
      window.removeEventListener('offline', handleBrowserOffline);
      window.removeEventListener('online', handleBrowserOnline);
    };
  }, [apiBase]);

  return online;
}

export interface ConnectionStatusBannerProps {
  /** Each app's own `API_BASE` (`process.env.NEXT_PUBLIC_API_URL`) — not read from env here, so this package stays build-config-free. */
  apiBase: string;
}

export function ConnectionStatusBanner({ apiBase }: ConnectionStatusBannerProps) {
  const online = useConnectionStatus(apiBase);

  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          className="fixed inset-x-0 top-0 z-[200] flex items-center justify-center gap-2.5 bg-status-danger-700 px-4 py-2.5 text-center text-sm font-medium text-text-on-dark shadow-md"
          role="status"
          aria-live="polite"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            className="shrink-0"
            aria-hidden
          >
            <path
              d="M2 2l20 20M8.5 10.5a7 7 0 0 1 7 0M5.5 7.5a11 11 0 0 1 7-2.5c1.9 0 3.7.5 5.2 1.4M12 17.5v.01"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Reconnecting to server&hellip; some actions may not work right now
        </motion.div>
      )}
    </AnimatePresence>
  );
}
