"use client";

import { useEffect, useRef, useState } from "react";
import { API_BASE } from "@/lib/api-client";

// /api/health is exempt from rate limiting (server/src/index.ts) specifically so this can
// poll it. Two consecutive failures before flipping to "offline" — a single slow response
// on a flaky student-mobile connection shouldn't flash the banner; the browser's own
// offline event (pulled cable, disabled radio) is trusted immediately since it's already
// a hard signal, not a guess.
const POLL_INTERVAL_MS = 15_000;
const FETCH_TIMEOUT_MS = 5_000;
const FAILURES_BEFORE_OFFLINE = 2;

export function useConnectionStatus(): boolean {
  const [online, setOnline] = useState(true);
  const failuresRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout>;

    async function check() {
      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(`${API_BASE}/api/health`, {
          signal: controller.signal,
          cache: "no-store",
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

    window.addEventListener("offline", handleBrowserOffline);
    window.addEventListener("online", handleBrowserOnline);
    check();

    return () => {
      cancelled = true;
      clearTimeout(pollTimer);
      window.removeEventListener("offline", handleBrowserOffline);
      window.removeEventListener("online", handleBrowserOnline);
    };
  }, []);

  return online;
}
