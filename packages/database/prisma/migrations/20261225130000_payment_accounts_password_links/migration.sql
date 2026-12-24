-- AlterTable
ALTER TABLE `Restaurant` ADD COLUMN `stripeAccountId` VARCHAR(191) NULL,
    ADD COLUMN `stripeReady` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `PasswordLink` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PasswordLink_tokenHash_key`(`tokenHash`),
    INDEX `PasswordLink_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Restaurant_stripeAccountId_key` ON `Restaurant`(`stripeAccountId`);

-- AddForeignKey
ALTER TABLE `PasswordLink` ADD CONSTRAINT `PasswordLink_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
