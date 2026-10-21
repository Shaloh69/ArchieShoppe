import { Card, CardBody } from "@heroui/card";
import { Skeleton as HeroSkeleton } from "@heroui/skeleton";
import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: mirrors the per-tab KPI-card skeleton each `/reports` tab already builds
// for its own fetch state (3-tile row, same label-bar + number-bar card as `/overview`).
export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton variant="text" count={2} className="max-w-sm" />
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="border border-border-subtle bg-surface-bg-2">
            <CardBody className="gap-2 p-4">
              <HeroSkeleton className="h-3 w-24 rounded" />
              <HeroSkeleton className="h-8 w-20 rounded" />
            </CardBody>
          </Card>
        ))}
      </div>
      <LoadingStage label="Loading reports…">
        <Skeleton variant="table-row" count={6} />
      </LoadingStage>
    </div>
  );
}
