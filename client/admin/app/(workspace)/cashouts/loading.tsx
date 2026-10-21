import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

export default function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton variant="text" count={1} className="max-w-[180px]" />
      <LoadingStage label="Loading cashout requests…">
        <Skeleton variant="table-row" count={5} />
      </LoadingStage>
    </div>
  );
}
