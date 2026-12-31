-- CreateEnum
CREATE TYPE "StudentMaterialType" AS ENUM ('PDF', 'DOCUMENT', 'VIDEO', 'LINK', 'OTHER');

-- CreateTable
CREATE TABLE "StudentMaterial" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" "StudentMaterialType" NOT NULL DEFAULT 'PDF',
    "fileUrl" TEXT NOT NULL,
    "fileSize" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudentMaterial_organisationId_classId_idx" ON "StudentMaterial"("organisationId", "classId");

-- CreateIndex
CREATE INDEX "StudentMaterial_subjectId_idx" ON "StudentMaterial"("subjectId");

-- CreateIndex
CREATE INDEX "StudentMaterial_uploadedById_idx" ON "StudentMaterial"("uploadedById");

-- AddForeignKey
ALTER TABLE "StudentMaterial" ADD CONSTRAINT "StudentMaterial_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentMaterial" ADD CONSTRAINT "StudentMaterial_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentMaterial" ADD CONSTRAINT "StudentMaterial_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentMaterial" ADD CONSTRAINT "StudentMaterial_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
