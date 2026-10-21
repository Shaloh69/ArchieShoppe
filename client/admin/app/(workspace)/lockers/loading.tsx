import { Skeleton as HeroSkeleton } from "@heroui/skeleton";
import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: mirrors `/lockers`' own in-component fetch-state skeleton exactly — the
// six-cell fleet grid (ADMIN-METRICS §4), not a generic card-grid shape.
export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton variant="text" count={2} className="max-w-sm" />
      <LoadingStage label="Loading lockers…">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <HeroSkeleton key={i} className="h-44 rounded-xl bg-surface-bg-3" />
          ))}
        </div>
      </LoadingStage>
    </div>
  );
}
