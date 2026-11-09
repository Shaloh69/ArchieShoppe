// Reference: design/references/pages/admin-lockers/
// The route's loading frame is the page's own (template loading/skeletons): the head, then the six locker plates.
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";

import "@/components/subscriptions-admin/subscriptions-admin.css";
import "@/components/lockers-admin/lockers-admin.css";

export default function Loading() {
  return (
    <article className="subs lk" data-lockers="loading">
      <header className="subs-head">
        <h1 className="subs-h1">Lockers</h1>
      </header>
      <SkeletonGroup label="Loading the lockers" className="lk-bank">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bone key={i} shape="block" w="100%" h="7.5rem" />
        ))}
      </SkeletonGroup>
    </article>
  );
}
