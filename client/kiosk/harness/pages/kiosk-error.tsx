"use client";

// Reference: design/references/pages/kiosk-error/
// TEMPORARY: renders today's error boundary for its before capture only; replaced by the rebuilt screen.
import OldError from "@/app/error";

export default function KioskErrorHarness() {
  return (
    <div data-harness-ready="">
      <OldError error={new Error("Harness: a screen failed to render")} reset={() => {}} />
    </div>
  );
}
