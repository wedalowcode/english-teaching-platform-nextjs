-- CreateTable
CREATE TABLE "trial_applications" (
    "id" BIGSERIAL NOT NULL,
    "customer_id" BIGINT NOT NULL,
    "student_name" VARCHAR(50) NOT NULL,
    "student_grade" VARCHAR(50) NOT NULL,
    "preferred_time" VARCHAR(200) NOT NULL,
    "remark" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trial_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "trial_applications_status_created_at_idx" ON "trial_applications"("status", "created_at");

-- CreateIndex
CREATE INDEX "trial_applications_customer_id_created_at_idx" ON "trial_applications"("customer_id", "created_at");

-- CreateIndex
CREATE INDEX "trial_applications_created_by_id_created_at_idx" ON "trial_applications"("created_by_id", "created_at");

-- AddForeignKey
ALTER TABLE "trial_applications" ADD CONSTRAINT "trial_applications_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trial_applications" ADD CONSTRAINT "trial_applications_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
