// Kiosk screens not yet rebuilt (Phase 5D): today's padded gradient frame, unchanged, so their old visual baselines hold.
// Screens move from (old) into (rebuilt) as each is rebuilt and switched; (old) is deleted when the last one has moved.
export default function OldScreensLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-surface-bg-0 via-surface-bg-1 to-surface-bg-2 px-3 py-4 sm:px-4 md:px-8 md:py-6">
      <div className="mx-auto w-full max-w-[1700px]">{children}</div>
    </main>
  );
}
