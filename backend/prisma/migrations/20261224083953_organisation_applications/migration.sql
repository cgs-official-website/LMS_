-- CreateEnum
CREATE TYPE "OrganisationApplicationStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PAYMENT_PENDING', 'ACTIVATED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrganisationType" ADD VALUE 'UNIVERSITY';
ALTER TYPE "OrganisationType" ADD VALUE 'OTHER';

-- CreateTable
CREATE TABLE "OrganisationApplication" (
    "id" TEXT NOT NULL,
    "applicationNumber" TEXT NOT NULL,
    "organisationName" TEXT NOT NULL,
    "organisationType" TEXT NOT NULL,
    "registrationNumber" TEXT,
    "website" TEXT,
    "country" TEXT,
    "address" TEXT,
    "contactName" TEXT NOT NULL,
    "designation" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "expectedStudents" INTEGER,
    "expectedTeachers" INTEGER,
    "interestedPlanId" TEXT,
    "message" TEXT,
    "status" "OrganisationApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "organisationId" TEXT,
    "adminUserId" TEXT,
    "subscriptionId" TEXT,
    "paymentVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganisationApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrganisationApplication_applicationNumber_key" ON "OrganisationApplication"("applicationNumber");

-- CreateIndex
CREATE UNIQUE INDEX "OrganisationApplication_subscriptionId_key" ON "OrganisationApplication"("subscriptionId");

-- CreateIndex
CREATE INDEX "OrganisationApplication_email_idx" ON "OrganisationApplication"("email");

-- CreateIndex
CREATE INDEX "OrganisationApplication_status_createdAt_idx" ON "OrganisationApplication"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "OrganisationApplication" ADD CONSTRAINT "OrganisationApplication_interestedPlanId_fkey" FOREIGN KEY ("interestedPlanId") REFERENCES "SubscriptionPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationApplication" ADD CONSTRAINT "OrganisationApplication_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationApplication" ADD CONSTRAINT "OrganisationApplication_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationApplication" ADD CONSTRAINT "OrganisationApplication_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationApplication" ADD CONSTRAINT "OrganisationApplication_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "OrganisationSubscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;
