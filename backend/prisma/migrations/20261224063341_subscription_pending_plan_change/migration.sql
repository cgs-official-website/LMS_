-- AlterTable
ALTER TABLE "OrganisationSubscription" ADD COLUMN     "pendingPlanId" TEXT;

-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN     "visitorEmail" TEXT,
ADD COLUMN     "visitorName" TEXT;

-- AddForeignKey
ALTER TABLE "OrganisationSubscription" ADD CONSTRAINT "OrganisationSubscription_pendingPlanId_fkey" FOREIGN KEY ("pendingPlanId") REFERENCES "SubscriptionPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
