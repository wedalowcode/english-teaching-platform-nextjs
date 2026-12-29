-- AlterTable
ALTER TABLE "customers" ADD COLUMN     "stage" VARCHAR(20) NOT NULL DEFAULT 'new',
ADD COLUMN     "stage_changed_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "customer_stage_logs" (
    "id" BIGSERIAL NOT NULL,
    "customer_id" BIGINT NOT NULL,
    "from_stage" VARCHAR(20) NOT NULL,
    "to_stage" VARCHAR(20) NOT NULL,
    "reason" VARCHAR(500),
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_stage_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "customer_stage_logs_customer_id_created_at_idx" ON "customer_stage_logs"("customer_id", "created_at");

-- CreateIndex
CREATE INDEX "customers_owner_id_stage_idx" ON "customers"("owner_id", "stage");

-- AddForeignKey
ALTER TABLE "customer_stage_logs" ADD CONSTRAINT "customer_stage_logs_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_stage_logs" ADD CONSTRAINT "customer_stage_logs_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE "customers"
SET
  "stage" = 'following',
  "stage_changed_at" = COALESCE("last_follow_at", "created_at")
WHERE EXISTS (
  SELECT 1
  FROM "customer_follow_ups"
  WHERE "customer_follow_ups"."customer_id" = "customers"."id"
);