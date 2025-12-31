/*
  Warnings:

  - You are about to drop the column `messageBody` on the `MessageLog` table. All the data in the column will be lost.
  - You are about to drop the column `twilioSid` on the `MessageLog` table. All the data in the column will be lost.
  - You are about to drop the column `category` on the `Template` table. All the data in the column will be lost.
  - You are about to drop the column `contentSid` on the `Template` table. All the data in the column will be lost.
  - You are about to drop the column `language` on the `Template` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `Template` table. All the data in the column will be lost.
  - You are about to drop the column `variableMapping` on the `Template` table. All the data in the column will be lost.
  - Added the required column `message` to the `MessageLog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `content` to the `Template` table without a default value. This is not possible if the table is not empty.
  - Added the required column `variables` to the `Template` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "Template_contentSid_idx";

-- AlterTable
ALTER TABLE "MessageLog" DROP COLUMN "messageBody",
DROP COLUMN "twilioSid",
ADD COLUMN     "message" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Template" DROP COLUMN "category",
DROP COLUMN "contentSid",
DROP COLUMN "language",
DROP COLUMN "status",
DROP COLUMN "variableMapping",
ADD COLUMN     "content" TEXT NOT NULL,
ADD COLUMN     "variables" TEXT NOT NULL;
