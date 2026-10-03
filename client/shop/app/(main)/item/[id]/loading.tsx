import { Skeleton as HeroSkeleton } from "@heroui/skeleton";

// Phase 3 §3.1: mirrors the page component's own fetch-state skeleton exactly (see
// ItemDetailPage's `if (loading)` branch) so the route-level fallback and the
// post-hydration fallback never visibly swap shapes mid-load.
export default function Loading() {
  return (
    <div className="space-y-4">
      <HeroSkeleton className="aspect-square w-full rounded-2xl" />
      <HeroSkeleton className="h-32 w-full rounded-2xl" />
      <HeroSkeleton className="h-24 w-full rounded-2xl" />
    </div>
  );
}
