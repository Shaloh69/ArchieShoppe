-- Phase 5E E3 (docs/decisions/penalties-and-manual-payments.md): penalties, the account hold, a PENALTY wallet entry. Additive.
-- AlterTable
ALTER TABLE `users` ADD COLUMN `restrictedUntilReviewAt` DATETIME(3) NULL,
    ADD COLUMN `reviewRequestedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `wallet_transactions` MODIFY `type` ENUM('TOP_UP', 'PURCHASE', 'HOLD', 'RELEASE', 'REFUND', 'PARTIAL_REFUND', 'COMMISSION', 'SLOT_RENTAL', 'SELLER_PAYOUT', 'CASHOUT', 'CASHOUT_RETURN', 'PENALTY') NOT NULL;

-- CreateTable
CREATE TABLE `penalties` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `kind` ENUM('WRONG_ITEM_RETURN', 'LATE_RETURN', 'LOCKER_LEFT_OPEN', 'STOCK_SHORTFALL', 'NO_DROP_OFF', 'UNCOLLECTED_ITEM', 'REPEAT_NO_SHOW', 'ADMIN_ISSUED') NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('OPEN', 'PAID', 'WAIVED') NOT NULL DEFAULT 'OPEN',
    `reason` TEXT NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `itemId` VARCHAR(191) NULL,
    `openingId` VARCHAR(191) NULL,
    `issuedById` VARCHAR(191) NULL,
    `dueAt` DATETIME(3) NULL,
    `paidAt` DATETIME(3) NULL,
    `paidVia` VARCHAR(191) NULL,
    `waivedById` VARCHAR(191) NULL,
    `waivedAt` DATETIME(3) NULL,
    `waiveNote` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `penalties_userId_status_idx`(`userId`, `status`),
    INDEX `penalties_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `penalties` ADD CONSTRAINT `penalties_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

