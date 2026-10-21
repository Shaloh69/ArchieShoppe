import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: route-level skeleton for the navigation gap, shaped like the real 4-col
// product grid (`/browse`'s own in-component DesignSystemSkeleton uses the same shape
// for its post-mount fetch state — this covers the moment before that).
// Phase 5B §5B.5: the grid sits inside the same <LoadingStage/> the in-component state
// uses, so the tote-drop chip stays put across the hand-over instead of popping in.
export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton variant="text" count={1} className="max-w-[160px]" />
      <LoadingStage label="Finding listings…">
        <Skeleton
          variant="card-grid"
          count={8}
          gridColsClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
          className="gap-3 xl:gap-4"
        />
      </LoadingStage>
    </div>
  );
}
