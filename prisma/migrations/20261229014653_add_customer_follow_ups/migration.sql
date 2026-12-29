/*
  Warnings:

  - Added the required column `created_by_id` to the `customer_follow_ups` table without a default value. This is not possible if the table is not empty.
  - Added the required column `method` to the `customer_follow_ups` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "customer_follow_ups" ADD COLUMN     "created_by_id" TEXT NOT NULL,
ADD COLUMN     "method" VARCHAR(20) NOT NULL,
ADD COLUMN     "next_follow_at" TIMESTAMPTZ(6);

-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "last_follow_at" TIMESTAMPTZ(6),
ADD COLUMN     "next_follow_at" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX "customer_follow_ups_customer_id_created_at_idx" ON "customer_follow_ups"("customer_id", "created_at");

-- CreateIndex
CREATE INDEX "customers_owner_id_next_follow_at_idx" ON "customers"("owner_id", "next_follow_at");

-- AddForeignKey
ALTER TABLE "customer_follow_ups" ADD CONSTRAINT "customer_follow_ups_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
