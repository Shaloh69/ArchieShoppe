-- Phase 5E E11.16 / E11.18 (docs/decisions/problem-reports.md), additive: report a problem on an order (both sides), a listing or a
-- user, one admin queue. openKey's unique index is the one-open-report rule (set while OPEN, null once decided).
CREATE TABLE `problem_reports` (
    `id` VARCHAR(191) NOT NULL,
    `target` ENUM('ORDER', 'LISTING', 'USER') NOT NULL,
    `reporterId` VARCHAR(191) NOT NULL,
    `side` VARCHAR(10) NULL,
    `orderId` VARCHAR(191) NULL,
    `itemId` VARCHAR(191) NULL,
    `targetUserId` VARCHAR(191) NULL,
    `reason` ENUM('TOOK_MORE_THAN_PAID', 'WRONG_OR_DAMAGED_ITEM', 'LOCKER_LEFT_OPEN', 'DID_NOT_SHOW', 'PROHIBITED_LISTING', 'FAKE_LISTING', 'NEVER_DROPPED_OFF', 'ABUSE', 'OTHER') NOT NULL,
    `text` VARCHAR(1000) NOT NULL,
    `status` ENUM('OPEN', 'ACTIONED', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
    `openKey` VARCHAR(120) NULL,
    `decision` VARCHAR(500) NULL,
    `actions` JSON NULL,
    `decidedById` VARCHAR(191) NULL,
    `decidedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `problem_reports_openKey_key`(`openKey`),
    INDEX `problem_reports_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `problem_reports_orderId_idx`(`orderId`),
    INDEX `problem_reports_reporterId_idx`(`reporterId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `problem_report_media` (
    `id` VARCHAR(191) NOT NULL,
    `reportId` VARCHAR(191) NOT NULL,
    `kind` ENUM('PHOTO', 'VIDEO') NOT NULL DEFAULT 'PHOTO',
    `url` VARCHAR(500) NOT NULL,
    `mimeType` VARCHAR(100) NULL,
    `bytes` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `problem_report_media_reportId_idx`(`reportId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `problem_reports` ADD CONSTRAINT `problem_reports_reporterId_fkey` FOREIGN KEY (`reporterId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `problem_report_media` ADD CONSTRAINT `problem_report_media_reportId_fkey` FOREIGN KEY (`reportId`) REFERENCES `problem_reports`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED', 'CHAT_MESSAGE', 'LISTING_REVIEWED', 'VERIFICATION_DECIDED', 'ORDER_CANCELLED', 'PICKUP_REMINDER', 'RENTAL_ENDING', 'PENALTY_ISSUED', 'PENALTY_DECIDED', 'STOCK_REPORT_DECIDED', 'PROBLEM_REPORT_DECIDED') NOT NULL;
