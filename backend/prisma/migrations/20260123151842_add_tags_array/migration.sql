/*
  Warnings:

  - The `tags` column on the `Note` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `createdAt` column on the `Note` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Made the column `title` on table `Note` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Note" ALTER COLUMN "title" SET NOT NULL,
DROP COLUMN "tags",
ADD COLUMN     "tags" TEXT[],
DROP COLUMN "createdAt",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
