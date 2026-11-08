-- Phase 5E E5.2 (docs/decisions/locker-stock.md): stock counts and shortfall reports. Additive.
-- CreateTable
CREATE TABLE `stock_counts` (
    `id` VARCHAR(191) NOT NULL,
    `itemId` VARCHAR(191) NOT NULL,
    `sellerId` VARCHAR(191) NOT NULL,
    `expected` INTEGER NOT NULL,
    `counted` INTEGER NOT NULL,
    `shortfall` INTEGER NOT NULL,
    `status` ENUM('NONE', 'OPEN', 'RESOLVED') NOT NULL DEFAULT 'NONE',
    `note` TEXT NULL,
    `resolvedById` VARCHAR(191) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `resolveNote` TEXT NULL,
    `penaltyId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stock_counts_itemId_createdAt_idx`(`itemId`, `createdAt`),
    INDEX `stock_counts_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

