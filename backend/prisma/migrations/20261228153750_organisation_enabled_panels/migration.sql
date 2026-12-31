-- AlterTable
ALTER TABLE "Organisation" ADD COLUMN "enabledPanels" TEXT[] DEFAULT ARRAY['student', 'learner', 'teacher', 'instructor', 'organisation_admin'];
