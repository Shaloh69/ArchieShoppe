-- Phase 5E E11.3 (docs/decisions/listing-photos-video.md), additive: every listing photo in order, and an optional video.
ALTER TABLE `items` ADD COLUMN `imageUrls` JSON NULL,
    ADD COLUMN `videoUrl` VARCHAR(191) NULL;

-- Backfill: a listing's one photo becomes its first (and only) photo in the list.
UPDATE `items` SET `imageUrls` = JSON_ARRAY(`imageUrl`) WHERE `imageUrl` IS NOT NULL AND `imageUrls` IS NULL;
