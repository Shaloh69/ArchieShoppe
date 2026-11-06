"use client";

// Reference: design/references/components/idle-prompt/ (and its motion, design/references/motion/idle-warning/)
//
// After 30 s without a touch the kiosk warns ("Are you still there?") and counts the last 15 s; a touch on "I am still here"
// keeps going, "Start over" or zero ends the session: the same 45 s total and the same logout + /welcome as before the
// prompt existed (Phase 4 §4.1, pinned by qa/tests/kiosk-idle-timeout.spec.ts).

import { usePathname, useRouter } from "next/navigation";

import { IdlePrompt, useIdleWarning } from "@/components/idle-prompt/idle-prompt";
import { useAuth } from "@/contexts/auth-context";

export function KioskIdleGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  // Nothing to time out on the start screen; the Phase 5D harness renders one item for its gate, nobody is at the kiosk.
  const enabled = pathname !== "/welcome" && !pathname.startsWith("/harness");

  const { left, restart, endNow } = useIdleWarning(
    () => {
      // Shared public device: an idle timeout that only navigated, without ending the session, would leave the next person
      // in line able to browse and buy on the previous buyer's still-logged-in account and wallet (the refresh-token cookie
      // and in-memory access token both survive a client-side route change). The seller code flow was never authenticated
      // (verify-seller-code), so logout() is not needed then.
      if (user) logout();
      router.replace("/welcome");
    },
    { enabled },
  );

  return (
    <>
      {children}
      {enabled && <IdlePrompt left={left} signedIn={!!user} onStay={restart} onStartOver={endNow} />}
    </>
  );
}
