// Reference: design/references/pages/admin-users/
// The route's loading frame is the page's own (template loading/skeletons): the head, then account rows.
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";

import "@/components/subscriptions-admin/subscriptions-admin.css";
import "@/components/lockers-admin/lockers-admin.css";
import "@/components/users-admin/users-admin.css";

export default function Loading() {
  return (
    <article className="subs lk ua" data-users="loading">
      <header className="subs-head">
        <h1 className="subs-h1">Users</h1>
      </header>
      <SkeletonGroup label="Loading the accounts" className="ua-list">
        {[0, 1, 2, 3, 4].map((i) => (
          <Bone key={i} shape="block" w="100%" h="4.5rem" />
        ))}
      </SkeletonGroup>
    </article>
  );
}
