-- AlterTable
ALTER TABLE `locker_slots` ADD COLUMN `kioskDeviceId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `kiosk_devices` (
    `id` VARCHAR(191) NOT NULL,
    `deviceId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NULL,
    `hostname` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `kiosk_devices_deviceId_key`(`deviceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `locker_slots` ADD CONSTRAINT `locker_slots_kioskDeviceId_fkey` FOREIGN KEY (`kioskDeviceId`) REFERENCES `kiosk_devices`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill: register the one real ESP32 board that exists today under the identity it
-- already broadcasts ('Kiosk-1' — the literal previously hardcoded in
-- server/src/routes/items.ts, orders.ts and server/src/ws/wsState.ts), and point every
-- slot that already exists in this table at it. This preserves exact current behavior
-- on any database this migration runs against (including the eventual production
-- deploy), while giving a second kiosk's board a real registry row instead of a second
-- hardcoded string (Phase 4 §4.4).
INSERT INTO `kiosk_devices` (`id`, `deviceId`, `label`)
VALUES ('kiosk-device-kiosk-1', 'Kiosk-1', 'Kiosk PC #1');

UPDATE `locker_slots` SET `kioskDeviceId` = 'kiosk-device-kiosk-1' WHERE `kioskDeviceId` IS NULL;
