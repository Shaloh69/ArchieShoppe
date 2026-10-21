import { Skeleton as HeroSkeleton } from "@heroui/skeleton";
import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: same six-locker connected-device grid family as `/lockers` (both are the
// "Preline IoT dashboard" template reference, per TEMPLATE-LINKS) — `/monitor` itself
// only shows a bare <Spinner/> during its own fetch, so this is a real improvement, not
// just parity.
export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton variant="text" count={2} className="max-w-sm" />
      <LoadingStage label="Loading kiosk monitor…">
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <HeroSkeleton key={i} className="h-56 rounded-xl bg-surface-bg-3" />
          ))}
        </div>
      </LoadingStage>
    </div>
  );
}
