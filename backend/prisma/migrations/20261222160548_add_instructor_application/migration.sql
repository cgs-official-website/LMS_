-- CreateEnum
CREATE TYPE "InstructorApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'PAYMENT_PENDING', 'PAYMENT_VERIFIED');

-- AlterEnum
ALTER TYPE "PaymentType" ADD VALUE 'INSTRUCTOR_ONBOARDING_FEE';

-- AlterTable
ALTER TABLE "PaymentTransaction" ADD COLUMN     "instructorApplicationId" TEXT;

-- CreateTable
CREATE TABLE "InstructorApplication" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "areaOfExpertise" TEXT NOT NULL,
    "yearsExperience" INTEGER,
    "qualifications" TEXT,
    "portfolioUrl" TEXT,
    "message" TEXT,
    "status" "InstructorApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "paymentVerifiedAt" TIMESTAMP(3),
    "createdInstructorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstructorApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstructorApplication_createdInstructorId_key" ON "InstructorApplication"("createdInstructorId");

-- CreateIndex
CREATE INDEX "InstructorApplication_email_idx" ON "InstructorApplication"("email");

-- CreateIndex
CREATE INDEX "InstructorApplication_status_createdAt_idx" ON "InstructorApplication"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PaymentTransaction_instructorApplicationId_idx" ON "PaymentTransaction"("instructorApplicationId");

-- AddForeignKey
ALTER TABLE "InstructorApplication" ADD CONSTRAINT "InstructorApplication_createdInstructorId_fkey" FOREIGN KEY ("createdInstructorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_instructorApplicationId_fkey" FOREIGN KEY ("instructorApplicationId") REFERENCES "InstructorApplication"("id") ON DELETE SET NULL ON UPDATE CASCADE;
