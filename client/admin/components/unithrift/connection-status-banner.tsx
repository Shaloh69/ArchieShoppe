"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useConnectionStatus } from "@/hooks/use-connection-status";

/**
 * Sits in the root layout (every route, including auth/error/not-found) so a dropped
 * connection is never silent — a mobile student connection on campus WiFi is exactly the
 * case this exists for. Non-blocking: the rest of the page stays usable, since most reads
 * are fine from cache and it's the next write that will actually fail.
 */
export function ConnectionStatusBanner() {
  const online = useConnectionStatus();

  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 30 }}
          className="fixed inset-x-0 top-0 z-[200] flex items-center justify-center gap-2.5 bg-status-danger-700 px-4 py-2.5 text-center text-sm font-medium text-text-on-dark shadow-md"
          role="status"
          aria-live="polite"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-text-on-dark/70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-text-on-dark" />
          </span>
          Reconnecting to server&hellip; some actions may not work right now
        </motion.div>
      )}
    </AnimatePresence>
  );
}
