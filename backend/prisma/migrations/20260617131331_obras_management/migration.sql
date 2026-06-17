-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CustoCategoria" ADD VALUE 'TAXA';
ALTER TYPE "CustoCategoria" ADD VALUE 'IMPREVISTO';

-- AlterEnum
ALTER TYPE "ObraStatus" ADD VALUE 'CANCELADA';

-- AlterEnum
ALTER TYPE "ObraStepPhase" ADD VALUE 'POS_ENTREGA';

-- AlterTable
ALTER TABLE "obra_vistorias" ADD COLUMN     "checklist" JSONB,
ADD COLUMN     "conclusion" TEXT,
ADD COLUMN     "responsible" TEXT;

-- CreateTable
CREATE TABLE "obra_maintenances" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "obraId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "performedAt" TIMESTAMP(3) NOT NULL,
    "responsible" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "obra_maintenances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "obra_maintenances_companyId_idx" ON "obra_maintenances"("companyId");

-- CreateIndex
CREATE INDEX "obra_maintenances_obraId_idx" ON "obra_maintenances"("obraId");

-- AddForeignKey
ALTER TABLE "obra_maintenances" ADD CONSTRAINT "obra_maintenances_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "obra_maintenances" ADD CONSTRAINT "obra_maintenances_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "obras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "obra_maintenances" ADD CONSTRAINT "obra_maintenances_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
