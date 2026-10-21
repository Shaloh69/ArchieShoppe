import { Card, CardBody } from "@heroui/card";
import { Skeleton as HeroSkeleton } from "@heroui/skeleton";
import { LoadingStage, Skeleton } from "@unithrift/design-system/react";

// Phase 3 §3.1: mirrors `/overview`'s own in-component fetch-state skeleton exactly (the
// 5-tile KPI row is a label-bar + number-bar card, not a product-card shape, so the
// shared <Skeleton variant="card-grid"/> — built for image+text product cards — would be
// the wrong fit here) so the route-level and post-hydration fallbacks never swap shapes.
export default function Loading() {
  return (
    <LoadingStage label="Loading overview…">
      <div className="space-y-5">
        <Skeleton variant="text" count={2} className="max-w-sm" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="border border-border-subtle bg-surface-bg-2">
              <CardBody className="gap-2 p-4">
                <HeroSkeleton className="h-3 w-20 rounded" />
                <HeroSkeleton className="h-8 w-24 rounded" />
              </CardBody>
            </Card>
          ))}
        </div>
        <Skeleton variant="table-row" count={6} />
      </div>
    </LoadingStage>
  );
}
