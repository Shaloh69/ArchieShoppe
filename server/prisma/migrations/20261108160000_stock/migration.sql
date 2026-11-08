-- Phase 5E E5 (docs/decisions/locker-stock.md): units in a listing, units in an order. Additive, nullable (null = one).
-- AlterTable
ALTER TABLE `items` ADD COLUMN `stock` INTEGER NULL;

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `quantity` INTEGER NULL;

