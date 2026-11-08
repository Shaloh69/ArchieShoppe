# Admin navigation and overview for the marketplace pages (Phase 5E E8.1)

Date: 2026-11-08 (session 13).

- **Sidebar:** a fourth group, **Marketplace**, after Governance: Payment proofs, Penalties, Locker rentals, Locker openings, Stock
  reports, Chat reports. Last, so the three groups admins know keep their place. At 1440x900 the sidebar's scrolling list already
  ends at the Governance header, so the new group sits below the fold and no existing admin baseline is expected to move; the
  admin visual suite is the check (E8.1).
- **Overview:** a "Waiting on you" row after everything else on the page, one tile per queue (returns to decide, penalties owed
  with the amount, GCash proofs, stock reports, chat reports), each a link to its page, drawn like the page's own KPI cards.
  Its data is a new additive endpoint, `GET /api/reports/queue` (admin only), API-tested in `qa/tests/api-audit/report-queue.spec.ts`
  (401/403, and the counts follow real rows). The overview's frozen visual run serves a fixture for it.
- **/refunds:** each row's refund id links to its Return review page (`/refunds/[id]`, E1.3), styled to inherit the cell (underline
  on hover only) so the list keeps its baseline.
- Works: `qa/tests/works/admin/e8-navigation.works.spec.ts` (every new page from the group; the overview counts equal the API's
  and a tile opens its page; a real refund row opens its review).
