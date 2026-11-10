-- Phase 5E E11.5 (docs/decisions/account-verification.md), additive: a student asks to be verified with a student-ID photo and an
-- admin approves (users.isVerified = true) or refuses with a reason the student reads. The photo is personal data: photoPath is a
-- path under PRIVATE_MEDIA_DIR (never under /media, never a URL), served only to its owner or an admin.
CREATE TABLE `verification_requests` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `photoPath` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(50) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REFUSED') NOT NULL DEFAULT 'PENDING',
    `reason` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `decidedAt` DATETIME(3) NULL,
    `decidedById` VARCHAR(191) NULL,

    INDEX `verification_requests_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `verification_requests_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `verification_requests` ADD CONSTRAINT `verification_requests_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_requests` ADD CONSTRAINT `verification_requests_decidedById_fkey` FOREIGN KEY (`decidedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED', 'CHAT_MESSAGE', 'LISTING_REVIEWED', 'VERIFICATION_DECIDED') NOT NULL;
