import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: `/listings` is table-shaped (ITEM/PRICE/SLOT/STATUS/UPDATED columns).
export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton variant="text" count={1} className="max-w-[160px]" />
      <LoadingStage label="Loading your listings…">
        <Skeleton variant="table-row" count={6} />
      </LoadingStage>
    </div>
  );
}
