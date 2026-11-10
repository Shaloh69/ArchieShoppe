-- Phase 5E E11.4 (docs/decisions/listing-review.md), additive: the reason an admin removed (rejected) a listing, which the seller
-- reads, and a notification kind for it. No backfill: older removals had no reason ("No reason recorded").
ALTER TABLE `items` ADD COLUMN `removedReason` VARCHAR(500) NULL,
    ADD COLUMN `removedAt` DATETIME(3) NULL,
    ADD COLUMN `removedById` VARCHAR(191) NULL;

ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED', 'CHAT_MESSAGE', 'LISTING_REVIEWED') NOT NULL;
