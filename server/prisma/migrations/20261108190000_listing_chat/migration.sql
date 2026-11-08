-- Phase 5E E7 (docs/decisions/listing-chat.md): listing chat threads, messages, blocks; users.chatMutedUntil; CHAT_MESSAGE notifications. Additive.
-- AlterTable
ALTER TABLE `notifications` MODIFY `kind` ENUM('ORDER_PLACED', 'ORDER_SOLD', 'ORDER_COMPLETED', 'REFUND_REQUESTED', 'REFUND_DECIDED', 'TOPUP_DECIDED', 'CASHOUT_DECIDED', 'REVIEW_RECEIVED', 'PAYMENT_DECIDED', 'CHAT_MESSAGE') NOT NULL;

-- AlterTable
ALTER TABLE `users` ADD COLUMN `chatMutedUntil` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `chat_threads` (
    `id` VARCHAR(191) NOT NULL,
    `itemId` VARCHAR(191) NOT NULL,
    `buyerId` VARCHAR(191) NOT NULL,
    `sellerId` VARCHAR(191) NOT NULL,
    `lastMessageAt` DATETIME(3) NULL,
    `buyerReadAt` DATETIME(3) NULL,
    `sellerReadAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `chat_threads_buyerId_idx`(`buyerId`),
    INDEX `chat_threads_sellerId_idx`(`sellerId`),
    UNIQUE INDEX `chat_threads_itemId_buyerId_key`(`itemId`, `buyerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `chat_messages` (
    `id` VARCHAR(191) NOT NULL,
    `threadId` VARCHAR(191) NOT NULL,
    `senderId` VARCHAR(191) NOT NULL,
    `body` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reportedAt` DATETIME(3) NULL,
    `reportedById` VARCHAR(191) NULL,
    `reportReason` TEXT NULL,
    `reportDismissedAt` DATETIME(3) NULL,
    `hiddenAt` DATETIME(3) NULL,
    `hiddenById` VARCHAR(191) NULL,

    INDEX `chat_messages_threadId_createdAt_idx`(`threadId`, `createdAt`),
    INDEX `chat_messages_senderId_createdAt_idx`(`senderId`, `createdAt`),
    INDEX `chat_messages_reportedAt_idx`(`reportedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `chat_blocks` (
    `id` VARCHAR(191) NOT NULL,
    `blockerId` VARCHAR(191) NOT NULL,
    `blockedId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `chat_blocks_blockerId_blockedId_key`(`blockerId`, `blockedId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `chat_threads` ADD CONSTRAINT `chat_threads_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_threads` ADD CONSTRAINT `chat_threads_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_threads` ADD CONSTRAINT `chat_threads_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_threadId_fkey` FOREIGN KEY (`threadId`) REFERENCES `chat_threads`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_messages` ADD CONSTRAINT `chat_messages_reportedById_fkey` FOREIGN KEY (`reportedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_blocks` ADD CONSTRAINT `chat_blocks_blockerId_fkey` FOREIGN KEY (`blockerId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `chat_blocks` ADD CONSTRAINT `chat_blocks_blockedId_fkey` FOREIGN KEY (`blockedId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
