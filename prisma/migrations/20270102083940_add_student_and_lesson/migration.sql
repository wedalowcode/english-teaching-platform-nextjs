-- AlterTable
ALTER TABLE "trial_applications" ADD COLUMN     "handled_at" TIMESTAMPTZ(6),
ADD COLUMN     "handled_by_id" TEXT,
ADD COLUMN     "student_id" BIGINT;

-- CreateTable
CREATE TABLE "students" (
    "id" BIGSERIAL NOT NULL,
    "customer_id" BIGINT NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "grade" VARCHAR(50) NOT NULL,
    "remark" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" BIGSERIAL NOT NULL,
    "student_id" BIGINT NOT NULL,
    "coach_id" BIGINT NOT NULL,
    "trial_application_id" BIGINT,
    "type" VARCHAR(20) NOT NULL DEFAULT 'regular',
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "meeting_url" VARCHAR(1000),
    "status" VARCHAR(20) NOT NULL DEFAULT 'scheduled',
    "remark" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "students_customer_id_name_idx" ON "students"("customer_id", "name");

-- CreateIndex
CREATE INDEX "students_created_by_id_created_at_idx" ON "students"("created_by_id", "created_at");

-- CreateIndex
CREATE INDEX "lessons_student_id_starts_at_idx" ON "lessons"("student_id", "starts_at");

-- CreateIndex
CREATE INDEX "lessons_coach_id_starts_at_idx" ON "lessons"("coach_id", "starts_at");

-- CreateIndex
CREATE INDEX "lessons_trial_application_id_created_at_idx" ON "lessons"("trial_application_id", "created_at");

-- CreateIndex
CREATE INDEX "lessons_status_starts_at_idx" ON "lessons"("status", "starts_at");

-- CreateIndex
CREATE INDEX "trial_applications_student_id_idx" ON "trial_applications"("student_id");

-- CreateIndex
CREATE INDEX "trial_applications_handled_by_id_handled_at_idx" ON "trial_applications"("handled_by_id", "handled_at");

-- AddForeignKey
ALTER TABLE "trial_applications" ADD CONSTRAINT "trial_applications_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trial_applications" ADD CONSTRAINT "trial_applications_handled_by_id_fkey" FOREIGN KEY ("handled_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_coach_id_fkey" FOREIGN KEY ("coach_id") REFERENCES "coaches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_trial_application_id_fkey" FOREIGN KEY ("trial_application_id") REFERENCES "trial_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
