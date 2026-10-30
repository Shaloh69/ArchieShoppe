"use client";

import { usePathname, useRouter } from "next/navigation";

import { useIdleTimeout } from "@/hooks/use-idle-timeout";
import { useAuth } from "@/contexts/auth-context";

export function KioskIdleGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  useIdleTimeout(() => {
    // The Phase 5D harness renders one item for its gate; nobody is at the kiosk.
    if (pathname === "/welcome" || pathname.startsWith("/harness")) return;
    // Shared public device: an idle timeout that only navigates, without ending the
    // session, would leave the next person in line able to browse and buy on the
    // previous buyer's still-logged-in account and wallet — the refresh-token cookie
    // and in-memory access token both survive a client-side route change on their own.
    // A logged-in buyer flow always ends here; the seller code-entry flow was never
    // authenticated in the first place (verify-seller-code), so logout() is a no-op then.
    if (user) logout();
    router.replace("/welcome");
  }, 45_000);

  return <>{children}</>;
}
