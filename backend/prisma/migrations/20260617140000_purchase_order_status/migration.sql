-- AlterEnum
ALTER TABLE "purchase_orders" ALTER COLUMN "status" DROP DEFAULT;
ALTER TYPE "PurchaseOrderStatus" RENAME TO "PurchaseOrderStatus_old";
CREATE TYPE "PurchaseOrderStatus" AS ENUM ('RASCUNHO', 'EMITIDA', 'APROVADA', 'CANCELADA', 'CONCLUIDA');
ALTER TABLE "purchase_orders" ALTER COLUMN "status" TYPE "PurchaseOrderStatus" USING ("status"::text::"PurchaseOrderStatus");
ALTER TABLE "purchase_orders" ALTER COLUMN "status" SET DEFAULT 'RASCUNHO';
DROP TYPE "PurchaseOrderStatus_old";
