-- CreateTable
CREATE TABLE `kiosk_ad_slides` (
    `id` VARCHAR(191) NOT NULL,
    `kind` ENUM('HOW_IT_WORKS', 'RECENT_ITEMS', 'SAFETY', 'QR') NOT NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `durationMs` INTEGER NOT NULL DEFAULT 16000,
    `heading` VARCHAR(191) NOT NULL,
    `content` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Backfill: the four slides client/kiosk/app/welcome/page.tsx already hardcodes,
-- carried over verbatim as the starting admin-editable rows (Phase 4 §4.2) so this
-- migration changes nothing about what the kiosk currently shows.
INSERT INTO `kiosk_ad_slides` (`id`, `kind`, `order`, `active`, `durationMs`, `heading`, `content`, `updatedAt`) VALUES
('kiosk-ad-how-it-works', 'HOW_IT_WORKS', 0, true, 16000, 'How UniThrift Works', '{"steps":[{"n":"1","title":"List & rent a locker","body":"Sellers post an item from their phone and rent one of six physical slots."},{"n":"2","title":"Photographed on drop-off","body":"A camera photographs the item the moment it''s placed — the reference photo for later."},{"n":"3","title":"Buyer picks up with a code","body":"Pay from your wallet, then unlock the locker right here with your pickup code."}]}', CURRENT_TIMESTAMP(3)),
('kiosk-ad-recent-items', 'RECENT_ITEMS', 1, true, 16000, 'Recently Listed on Campus', '{"limit":4}', CURRENT_TIMESTAMP(3)),
('kiosk-ad-safety', 'SAFETY', 2, true, 16000, 'Built for Campus Safety', '{"title":"Skip the risky meet-up.","body":"Every item is photographed on drop-off and handed over through a locked, verified locker — no off-campus meetups, no cash in hand."}', CURRENT_TIMESTAMP(3)),
('kiosk-ad-qr', 'QR', 3, true, 16000, 'Browse From Your Phone', '{"caption":"Scan to browse the full UniThrift catalogue anytime, from your own phone."}', CURRENT_TIMESTAMP(3));
