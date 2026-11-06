"use client";

// Reference: design/references/pages/kiosk-buy-browse/
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/** Sends a visitor who arrives signed out to /buy/login, once the session restore has answered; never after a sign-out here. */
export function useArrivalSignIn(authLoading: boolean, signedIn: boolean) {
  const router = useRouter();
  const decided = useRef(false);
  useEffect(() => {
    if (authLoading || decided.current) return;
    decided.current = true;
    if (!signedIn) router.replace("/buy/login");
  }, [authLoading, signedIn, router]);
}
