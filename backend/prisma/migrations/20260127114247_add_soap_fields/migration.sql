/*
  Warnings:

  - You are about to drop the column `soap` on the `Note` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Note" DROP CONSTRAINT "Note_patientId_fkey";

-- AlterTable
ALTER TABLE "Note" DROP COLUMN "soap",
ADD COLUMN     "assessment" TEXT,
ADD COLUMN     "objective" TEXT,
ADD COLUMN     "plan" JSONB,
ADD COLUMN     "subjective" TEXT,
ALTER COLUMN "patientId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
