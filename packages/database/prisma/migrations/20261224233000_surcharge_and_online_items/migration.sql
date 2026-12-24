-- AlterTable
ALTER TABLE `Restaurant` ADD COLUMN `surchargeDates` JSON NULL,
    ADD COLUMN `surchargeRate` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `surchargeSundays` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `MenuItem` ADD COLUMN `availableOnline` BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE `Order` ADD COLUMN `surcharge` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `surchargeRate` INTEGER NOT NULL DEFAULT 0;

