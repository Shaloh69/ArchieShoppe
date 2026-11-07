-- AlterTable
ALTER TABLE `items` ADD COLUMN `lockerSubscriptionId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `locker_subscriptions` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `slotId` VARCHAR(191) NOT NULL,
    `planId` VARCHAR(191) NOT NULL,
    `startsAt` DATETIME(3) NOT NULL,
    `endsAt` DATETIME(3) NOT NULL,
    `status` ENUM('ACTIVE', 'EXPIRED', 'ENDED') NOT NULL DEFAULT 'ACTIVE',
    `endedAt` DATETIME(3) NULL,
    `activeSlotId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `locker_subscriptions_activeSlotId_key`(`activeSlotId`),
    INDEX `locker_subscriptions_userId_idx`(`userId`),
    INDEX `locker_subscriptions_slotId_status_idx`(`slotId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `items_lockerSubscriptionId_idx` ON `items`(`lockerSubscriptionId`);

-- AddForeignKey
ALTER TABLE `items` ADD CONSTRAINT `items_lockerSubscriptionId_fkey` FOREIGN KEY (`lockerSubscriptionId`) REFERENCES `locker_subscriptions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `locker_subscriptions` ADD CONSTRAINT `locker_subscriptions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `locker_subscriptions` ADD CONSTRAINT `locker_subscriptions_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `locker_slots`(`slotId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `locker_subscriptions` ADD CONSTRAINT `locker_subscriptions_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `locker_subscription_plans`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- Backfill (Phase 5E E2, docs/decisions/locker-subscriptions.md): every listing that holds a locker today gets the subscription
-- it was paying for: its seller, its locker, its plan, from its creation to its subscriptionEndsAt; ACTIVE if not yet ended
-- (then it also owns activeSlotId), else EXPIRED. items.slotId is unique, so no two rows claim the same activeSlotId.
INSERT INTO `locker_subscriptions` (`id`, `userId`, `slotId`, `planId`, `startsAt`, `endsAt`, `status`, `activeSlotId`, `createdAt`, `updatedAt`)
SELECT CONCAT('lsub', SUBSTRING(i.`id`, 1, 180)), i.`sellerId`, i.`slotId`, i.`subscriptionPlanId`, i.`createdAt`, i.`subscriptionEndsAt`,
       IF(i.`subscriptionEndsAt` > NOW(3), 'ACTIVE', 'EXPIRED'),
       IF(i.`subscriptionEndsAt` > NOW(3), i.`slotId`, NULL),
       NOW(3), NOW(3)
FROM `items` i
WHERE i.`slotId` IS NOT NULL AND i.`subscriptionPlanId` IS NOT NULL AND i.`subscriptionEndsAt` IS NOT NULL;

UPDATE `items` i
JOIN `locker_subscriptions` s ON s.`id` = CONCAT('lsub', SUBSTRING(i.`id`, 1, 180))
SET i.`lockerSubscriptionId` = s.`id`;
