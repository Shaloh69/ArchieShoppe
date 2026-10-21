import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: order cards are seller-avatar-plus-text shaped, not a table.
export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton variant="text" count={1} className="max-w-[160px]" />
      <LoadingStage label="Loading your orders…">
        <Skeleton variant="avatar-text" count={5} />
      </LoadingStage>
    </div>
  );
}
