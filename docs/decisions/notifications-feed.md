# Notifications feed (Phase 5D, owner ruling 2026-10-30: new pages get their endpoints)

- **What:** table `notifications` (migration `20261105020000_notifications`, additive, FK to users ON DELETE CASCADE),
  `GET /api/notifications?unread=1&limit=`, `POST /api/notifications/:id/read`, `POST /api/notifications/read-all`
  (`server/src/routes/notifications.ts`, `services/notificationService.ts`). No existing route, field or WS shape changed.
- **Written** by `notify()` in the route after the real action succeeds (never inside a transaction, never throws): order
  placed (buyer) and sold (seller), order completed (admin route), refund requested (seller) and decided (buyer), top-up
  approved/rejected, cashout sent/denied, review received. Not yet written: kiosk pickup, hold auto-complete (no route to hook),
  listing approved/rejected (no such action yet).
- **Invariants:** own rows only (404 otherwise); read state only moves unread to read, idempotent; a body never carries a
  pickup code (the order holds it); a failed action writes nothing.
- **Tests:** `qa/tests/api-audit/notifications.spec.ts` (auth, ownership, read/read-all, filter, limit, refund and top-up events,
  no code in the feed); item works spec `components-notification-item.works.spec.ts`.
- **Live DB:** the migration reaches it only through a deploy, after a backup (Phase 6 rules).
