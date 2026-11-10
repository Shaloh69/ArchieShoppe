-- AlterTable
ALTER TABLE `items` ADD COLUMN `awaitingCollectionSince` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `pickedUpAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED', 'CHAT_MESSAGE', 'LISTING_REVIEWED', 'VERIFICATION_DECIDED', 'ORDER_CANCELLED', 'PICKUP_REMINDER', 'RENTAL_ENDING', 'PENALTY_ISSUED', 'PENALTY_DECIDED', 'STOCK_REPORT_DECIDED') NOT NULL;


-- Backfill (docs/decisions/pickup-clock-and-collection.md): an open order whose locker was already opened for its buyer is picked
-- up, so the new hold release completes it rather than cancelling it as "not collected". Openings exist since Phase 5E E4.
UPDATE `orders` o
JOIN (
  SELECT `orderId`, MIN(`unlockedAt`) AS `firstPickup`
  FROM `locker_openings`
  WHERE `role` IN ('BUYER', 'KEYPAD') AND `delivered` = 1 AND `orderId` IS NOT NULL
  GROUP BY `orderId`
) p ON p.`orderId` = o.`id`
SET o.`pickedUpAt` = p.`firstPickup`
WHERE o.`status` IN ('HELD', 'REFUND_REQUESTED') AND o.`pickedUpAt` IS NULL;
