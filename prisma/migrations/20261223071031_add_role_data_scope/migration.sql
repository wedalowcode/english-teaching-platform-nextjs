-- CreateEnum
CREATE TYPE "DataScope" AS ENUM ('SELF', 'ALL');

-- CreateTable
CREATE TABLE "role_data_scopes" (
    "role_id" TEXT NOT NULL,
    "resource" VARCHAR(50) NOT NULL,
    "scope" "DataScope" NOT NULL,

    CONSTRAINT "role_data_scopes_pkey" PRIMARY KEY ("role_id","resource")
);

-- AddForeignKey
ALTER TABLE "role_data_scopes" ADD CONSTRAINT "role_data_scopes_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
