-- Phase 5E E6 (docs/decisions/gcash-qr-and-proofs.md): GCash payment proofs + a PAYMENT_DECIDED notification kind. Additive.
-- AlterTable
ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED') NOT NULL;

-- CreateTable
CREATE TABLE `payment_proofs` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `kind` ENUM('TOPUP', 'PENALTY') NOT NULL,
    `topUpId` VARCHAR(191) NULL,
    `penaltyId` VARCHAR(191) NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `gcashReference` VARCHAR(40) NOT NULL,
    `proofUrl` VARCHAR(191) NOT NULL,
    `status` ENUM('SUBMITTED', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'SUBMITTED',
    `rejectReason` TEXT NULL,
    `duplicateOfId` VARCHAR(191) NULL,
    `reviewedById` VARCHAR(191) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `payment_proofs_status_idx`(`status`),
    INDEX `payment_proofs_gcashReference_idx`(`gcashReference`),
    INDEX `payment_proofs_topUpId_idx`(`topUpId`),
    INDEX `payment_proofs_penaltyId_idx`(`penaltyId`),
    INDEX `payment_proofs_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `payment_proofs` ADD CONSTRAINT `payment_proofs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
