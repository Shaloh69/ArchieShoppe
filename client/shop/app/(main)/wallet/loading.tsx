import { LoadingStage, Skeleton } from "@unithrift/design-system/react";
import { Skeleton as HeroSkeleton } from "@heroui/skeleton";

// Phase 3 §3.1: balance card (one-off shape, HeroUI's own primitive per the design
// system's documented escape hatch) above the real ledger table.
export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton variant="text" count={2} className="max-w-xs" />
      <HeroSkeleton className="h-28 w-full rounded-2xl bg-surface-bg-3" />
      <HeroSkeleton className="h-40 w-full rounded-2xl bg-surface-bg-3" />
      <div className="space-y-3">
        <Skeleton variant="text" count={1} className="max-w-[160px]" />
        <LoadingStage label="Loading transactions…">
          <Skeleton variant="table-row" count={5} />
        </LoadingStage>
      </div>
    </div>
  );
}
