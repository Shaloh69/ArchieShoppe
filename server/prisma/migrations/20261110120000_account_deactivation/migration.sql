-- Phase 5E E8.3 (docs/decisions/admin-lockers-revamp.md): admin deactivation / reactivation / deletion with a reason, every change kept. Additive.
-- AlterTable
ALTER TABLE `users` ADD COLUMN `deactivatedAt` DATETIME(3) NULL,
    ADD COLUMN `deactivatedBy` VARCHAR(191) NULL,
    ADD COLUMN `deactivationReason` VARCHAR(500) NULL,
    ADD COLUMN `deletedAt` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `account_status_changes` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `action` ENUM('DEACTIVATE', 'REACTIVATE', 'DELETE') NOT NULL,
    `reason` VARCHAR(500) NOT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `account_status_changes_userId_idx`(`userId`),
    INDEX `account_status_changes_adminId_idx`(`adminId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `account_status_changes` ADD CONSTRAINT `account_status_changes_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `account_status_changes` ADD CONSTRAINT `account_status_changes_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
