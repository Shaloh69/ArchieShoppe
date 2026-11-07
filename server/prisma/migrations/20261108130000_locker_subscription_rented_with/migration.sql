-- Phase 5E E2 (docs/decisions/locker-subscriptions.md): which listing a subscription was rented with in the old one-step flow,
-- so removing that listing still frees the locker as it always did. Additive, nullable.
ALTER TABLE `locker_subscriptions` ADD COLUMN `rentedWithItemId` VARCHAR(191) NULL;

-- Every subscription the first migration backfilled came from a listing's own rental.
UPDATE `locker_subscriptions` s JOIN `items` i ON i.`lockerSubscriptionId` = s.`id`
SET s.`rentedWithItemId` = i.`id`
WHERE s.`id` = CONCAT('lsub', SUBSTRING(i.`id`, 1, 180));
