-- Phase 5E E4 (docs/decisions/locker-openings-and-recordings.md): locker openings and their recordings. Additive.
-- CreateTable
CREATE TABLE `locker_openings` (
    `id` VARCHAR(191) NOT NULL,
    `slotId` VARCHAR(191) NOT NULL,
    `role` ENUM('SELLER', 'BUYER', 'RETURN', 'ADMIN', 'KEYPAD', 'TEST') NOT NULL,
    `userId` VARCHAR(191) NULL,
    `orderId` VARCHAR(191) NULL,
    `itemId` VARCHAR(191) NULL,
    `expectedQuantity` INTEGER NULL,
    `delivered` BOOLEAN NOT NULL DEFAULT false,
    `unlockedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `recordingStatus` ENUM('NONE', 'REQUESTED', 'RECORDING', 'DONE', 'FAILED', 'UNAVAILABLE', 'DELETED') NOT NULL DEFAULT 'NONE',
    `recordingStartedAt` DATETIME(3) NULL,
    `recordingEndedAt` DATETIME(3) NULL,
    `recordingUrl` VARCHAR(191) NULL,
    `recordingSeconds` INTEGER NULL,
    `recordingError` VARCHAR(191) NULL,
    `closedConfirmed` BOOLEAN NULL,
    `reviewedById` VARCHAR(191) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `reviewNote` TEXT NULL,
    `penaltyId` VARCHAR(191) NULL,

    INDEX `locker_openings_slotId_unlockedAt_idx`(`slotId`, `unlockedAt`),
    INDEX `locker_openings_itemId_idx`(`itemId`),
    INDEX `locker_openings_orderId_idx`(`orderId`),
    INDEX `locker_openings_recordingStatus_idx`(`recordingStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `locker_openings` ADD CONSTRAINT `locker_openings_slotId_fkey` FOREIGN KEY (`slotId`) REFERENCES `locker_slots`(`slotId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `locker_openings` ADD CONSTRAINT `locker_openings_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

