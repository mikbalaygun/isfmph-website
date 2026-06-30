-- AlterTable
ALTER TABLE "membership_applications" ADD COLUMN     "interests" TEXT[] DEFAULT ARRAY[]::TEXT[];
