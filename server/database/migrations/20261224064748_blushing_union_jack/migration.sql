CREATE TYPE "storage_type" AS ENUM('local', 's3', 'gcs');--> statement-breakpoint
ALTER TABLE "filemanagers" ADD COLUMN "storage" "storage_type" NOT NULL;--> statement-breakpoint
DROP INDEX "idx_user_id_extension";--> statement-breakpoint
CREATE INDEX "idx_user_id_extension" ON "filemanagers" ("user_id","storage","extension");