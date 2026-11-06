"use client";

// Reference: design/references/pages/kiosk-welcome/
// QA mode only: ?view=choose opens the screen on its CHOOSE view, so the visual spec captures both views on the real route.
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { QA_MODE } from "@/lib/qa-mode";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";

function Welcome() {
  const view = useSearchParams().get("view");
  return <WelcomeScreen initialView={QA_MODE && view === "choose" ? "choose" : "idle"} />;
}

export default function KioskWelcomePage() {
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  );
}
