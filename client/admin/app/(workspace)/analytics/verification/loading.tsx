import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";

// Phase 3 §3.1: mirrors the page's own in-component fetch-state skeleton exactly (4-tile
// KPI row + a slightly taller chart block — the real page's own number) so the
// route-level and post-hydration fallbacks never swap shapes.
export default function Loading() {
  return (
    <LoadingStage label="Loading verification analytics…">
      <div className="space-y-5">
        <Skeleton className="h-16 w-80 rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </LoadingStage>
  );
}
