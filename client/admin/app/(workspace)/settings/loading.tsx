import { Card, CardBody, CardHeader } from "@heroui/card";
import { Skeleton } from "@heroui/skeleton";

// Phase 3 §3.1: mirrors `/settings`' real two-card layout (platform fee + subscription
// plans) — each card's own header copy is static, only the body is ever loading, so this
// keeps the headers and shapes only the parts that really are a fetch-state gap.
export default function Loading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-7 w-32 rounded-lg" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="panel-surface">
          <CardHeader className="flex flex-col items-start gap-1 px-5 pt-5">
            <p className="text-base font-semibold text-text-1">Platform Fee</p>
          </CardHeader>
          <CardBody className="px-5 pb-5">
            <Skeleton className="h-10 w-full rounded-lg" />
          </CardBody>
        </Card>
        <Card className="panel-surface">
          <CardHeader className="flex flex-col items-start gap-1 px-5 pt-5">
            <p className="text-base font-semibold text-text-1">Subscription Plans</p>
          </CardHeader>
          <CardBody className="space-y-4 px-5 pb-5">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
