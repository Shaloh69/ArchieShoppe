// The frame every gated kiosk harness baseline was captured in (Phase 5D, before the screens moved into route groups):
// the old padded gradient, kept exactly so those baselines stay valid. Harness only; no kiosk screen uses it.
export default function HarnessLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-surface-bg-0 via-surface-bg-1 to-surface-bg-2 px-3 py-4 sm:px-4 md:px-8 md:py-6">
      <div className="mx-auto w-full max-w-[1700px]">{children}</div>
    </main>
  );
}
