-- Phase 5E E11.25, additive: the reviewed seller replies to a review once.
ALTER TABLE `reviews` ADD COLUMN `sellerReply` VARCHAR(500) NULL, ADD COLUMN `sellerRepliedAt` DATETIME(3) NULL;
