-- AlterTable
ALTER TABLE `Reservation` ADD COLUMN `cancelledAt` DATETIME(3) NULL,
    ADD COLUMN `cardStatus` ENUM('NONE', 'WAITING', 'SAVED', 'CHARGED') NOT NULL DEFAULT 'NONE',
    ADD COLUMN `feeAttempts` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `feeIntentId` VARCHAR(191) NULL,
    ADD COLUMN `feeNoticeHours` INTEGER NULL,
    ADD COLUMN `feeTotal` INTEGER NULL,
    ADD COLUMN `holdUntil` DATETIME(3) NULL,
    ADD COLUMN `manageToken` VARCHAR(191) NULL,
    ADD COLUMN `stripeCustomerId` VARCHAR(191) NULL,
    ADD COLUMN `stripePaymentMethodId` VARCHAR(191) NULL,
    ADD COLUMN `stripeSetupId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Restaurant` ADD COLUMN `cancelNoticeHours` INTEGER NOT NULL DEFAULT 8,
    ADD COLUMN `cardGuaranteeOver` INTEGER NULL,
    ADD COLUMN `noShowFee` INTEGER NOT NULL DEFAULT 1500;

-- CreateIndex
CREATE UNIQUE INDEX `Reservation_manageToken_key` ON `Reservation`(`manageToken`);

-- CreateIndex
CREATE UNIQUE INDEX `Reservation_stripeSetupId_key` ON `Reservation`(`stripeSetupId`);

-- CreateIndex
CREATE INDEX `Reservation_holdUntil_idx` ON `Reservation`(`holdUntil`);

