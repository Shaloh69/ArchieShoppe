"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useConnectionStatus } from "@/hooks/use-connection-status";

/**
 * The kiosk is a single fixed public device — every screen depends on the server (code
 * verification, camera capture upload, wallet debits) so a dropped connection isn't a
 * "some actions may fail" situation the way it is on the general web app; it's "nothing
 * on this screen can complete." A full-screen blocking overlay says so honestly instead
 * of leaving whatever half-finished screen the buyer/seller was on to silently hang.
 * Whatever was on screen stays mounted underneath and resumes the moment the poll in
 * useConnectionStatus sees the server again — nothing is lost or reset.
 */
export function KioskConnectionGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const online = useConnectionStatus();

  return (
    <>
      {children}
      <AnimatePresence>
        {!online && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 backdrop-blur-sm"
            role="alert"
            aria-live="assertive"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="mx-6 max-w-md rounded-2xl border border-border-subtle bg-surface-bg-2 p-8 text-center shadow-2xl"
            >
              <span className="relative mx-auto flex h-16 w-16 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-warning-600/40" />
                <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-status-warning-100">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" className="text-status-warning-700" aria-hidden>
                    <path
                      d="M2 2l20 20M8.5 10.5a7 7 0 0 1 7 0M5.5 7.5a11 11 0 0 1 7-2.5c1.9 0 3.7.5 5.2 1.4M12 17.5v.01"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </span>
              <h2 className="mt-5 text-2xl font-bold text-text-1">
                Reconnecting to server&hellip;
              </h2>
              <p className="mt-2 text-base text-text-2">
                This screen isn&apos;t going anywhere. Hang tight &mdash; it&apos;ll
                pick up right where you left off once the connection is back.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
