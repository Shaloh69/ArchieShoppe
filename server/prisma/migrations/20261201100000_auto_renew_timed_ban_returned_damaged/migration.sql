-- Owner 2026-12-01 (docs/decisions/auto-renew-timed-ban-returned-items.md), additive only:
-- a locker rental renews itself from the wallet (off for every existing rental; the seller turns it on), a temporary
-- deactivation ends by itself, and an approved refund's returned item is marked damaged (off sale) for the seller to deal with.
ALTER TABLE `locker_subscriptions` ADD COLUMN `autoRenew` BOOLEAN NOT NULL DEFAULT false, ADD COLUMN `lowBalanceNoticeFor` DATETIME(3) NULL;
ALTER TABLE `users` ADD COLUMN `deactivatedUntil` DATETIME(3) NULL;
ALTER TABLE `items` ADD COLUMN `returnedDamagedAt` DATETIME(3) NULL;
