-- CreateEnum
CREATE TYPE "ContractOrigin" AS ENUM ('NOVO', 'RENOVACAO', 'ADITIVO');

-- AlterTable
ALTER TABLE "contracts" ADD COLUMN     "origin" "ContractOrigin" NOT NULL DEFAULT 'NOVO',
ADD COLUMN     "originalContractId" TEXT,
ADD COLUMN     "terminatedAt" TIMESTAMP(3),
ADD COLUMN     "terminationReason" TEXT;

-- CreateIndex
CREATE INDEX "contracts_originalContractId_idx" ON "contracts"("originalContractId");

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_originalContractId_fkey" FOREIGN KEY ("originalContractId") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
