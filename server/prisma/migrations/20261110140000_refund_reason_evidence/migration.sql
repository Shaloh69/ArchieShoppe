-- Phase 5E E11.1 (docs/decisions/refund-reason-and-evidence.md): the buyer's refund reason is kept on the refund (it was required
-- but stored only in the audit log), an optional reason kind, and the buyer's evidence photos and videos. Additive.
-- AlterTable
ALTER TABLE `refunds` ADD COLUMN `reason` VARCHAR(500) NULL,
    ADD COLUMN `reasonKind` ENUM('NOT_AS_DESCRIBED', 'DAMAGED', 'WRONG_ITEM', 'MISSING_PARTS', 'CHANGED_MIND', 'OTHER') NULL;

-- CreateTable
CREATE TABLE `refund_evidence` (
    `id` VARCHAR(191) NOT NULL,
    `refundId` VARCHAR(191) NOT NULL,
    `kind` ENUM('PHOTO', 'VIDEO') NOT NULL DEFAULT 'PHOTO',
    `url` VARCHAR(500) NOT NULL,
    `mimeType` VARCHAR(100) NULL,
    `bytes` INTEGER NULL,
    `uploadedById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `refund_evidence_refundId_idx`(`refundId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `refund_evidence` ADD CONSTRAINT `refund_evidence_refundId_fkey` FOREIGN KEY (`refundId`) REFERENCES `refunds`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: every existing refund's reason from its REFUND_REQUESTED audit row (the only place it was kept until now).
UPDATE `refunds` r
JOIN (
    SELECT a.`entity` AS orderId, JSON_UNQUOTE(JSON_EXTRACT(a.`metadata`, '$.reason')) AS reason
    FROM `audit_logs` a
    JOIN (
        SELECT `entity`, MAX(`createdAt`) AS latest FROM `audit_logs` WHERE `action` = 'REFUND_REQUESTED' GROUP BY `entity`
    ) last ON last.`entity` = a.`entity` AND last.latest = a.`createdAt`
    WHERE a.`action` = 'REFUND_REQUESTED'
) src ON src.orderId = r.`orderId`
SET r.`reason` = LEFT(src.reason, 500)
WHERE r.`reason` IS NULL AND src.reason IS NOT NULL AND src.reason <> 'null';
