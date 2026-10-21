import { Skeleton as HeroSkeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";

// Phase 3 §3.1: mirrors the page component's own fetch-state skeleton exactly (see
// ItemDetailPage's `if (loading)` branch) so the route-level fallback and the
// post-hydration fallback never visibly swap shapes mid-load.
export default function Loading() {
  return (
    <LoadingStage label="Loading item…">
      <div className="space-y-4">
        <HeroSkeleton className="aspect-square w-full rounded-2xl" />
        <HeroSkeleton className="h-32 w-full rounded-2xl" />
        <HeroSkeleton className="h-24 w-full rounded-2xl" />
      </div>
    </LoadingStage>
  );
}
