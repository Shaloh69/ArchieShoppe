import { LoadingStage, Skeleton } from "@unithrift/design-system/react";
import { Skeleton as HeroSkeleton } from "@heroui/skeleton";

// Phase 3 §3.1: avatar + name/stats header, then the grouped settings menu rows.
export default function Loading() {
  return (
    <LoadingStage label="Loading your profile…">
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <HeroSkeleton className="h-20 w-20 shrink-0 rounded-full bg-surface-bg-3" />
          <div className="flex-1 space-y-2">
            <HeroSkeleton className="h-4 w-1/2 rounded bg-surface-bg-3" />
            <HeroSkeleton className="h-3 w-1/3 rounded bg-surface-bg-3" />
          </div>
        </div>
        <Skeleton variant="table-row" count={6} />
      </div>
    </LoadingStage>
  );
}
