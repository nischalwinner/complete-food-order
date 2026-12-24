-- AlterTable
ALTER TABLE `Reservation` ADD COLUMN `seatedAt` DATETIME(3) NULL,
    MODIFY `status` ENUM('PENDING', 'CONFIRMED', 'SEATED', 'CANCELLED', 'COMPLETED', 'NO_SHOW') NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE `Order` ADD COLUMN `discount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `discountReason` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Payment` ADD COLUMN `tip` INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `WaitlistEntry` (
    `id` VARCHAR(191) NOT NULL,
    `restaurantId` VARCHAR(191) NOT NULL,
    `customerName` VARCHAR(191) NOT NULL,
    `customerPhone` VARCHAR(191) NULL,
    `customerEmail` VARCHAR(191) NULL,
    `partySize` INTEGER NOT NULL,
    `quotedMinutes` INTEGER NOT NULL DEFAULT 15,
    `notes` VARCHAR(191) NULL,
    `status` ENUM('WAITING', 'NOTIFIED', 'SEATED', 'LEFT') NOT NULL DEFAULT 'WAITING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `WaitlistEntry_restaurantId_status_createdAt_idx`(`restaurantId`, `status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `WaitlistEntry` ADD CONSTRAINT `WaitlistEntry_restaurantId_fkey` FOREIGN KEY (`restaurantId`) REFERENCES `Restaurant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

