ALTER TABLE "chart_of_accounts" DROP CONSTRAINT "uniq_user_id_code";--> statement-breakpoint
DROP INDEX "idx_user_id_account_type";--> statement-breakpoint
DROP INDEX "idx_user_id_extension";--> statement-breakpoint
DROP INDEX "idx_user_id";--> statement-breakpoint
DROP INDEX "uniq_user_id_name";--> statement-breakpoint
ALTER TABLE "chart_of_accounts" ADD COLUMN "organization_id" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "filemanagers" ADD COLUMN "organization_id" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "organization_id" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "users_organizations" ADD PRIMARY KEY ("user_id","organization_id");--> statement-breakpoint
ALTER TABLE "chart_of_accounts" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "filemanagers" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "categories" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "users_organizations" ALTER COLUMN "user_id" DROP DEFAULT;--> statement-breakpoint
DROP SEQUENCE "users_organizations_user_id_seq";--> statement-breakpoint
ALTER TABLE "users_organizations" ALTER COLUMN "user_id" SET DATA TYPE bigint USING "user_id"::bigint;--> statement-breakpoint
ALTER TABLE "users_organizations" ALTER COLUMN "organization_id" DROP DEFAULT;--> statement-breakpoint
DROP SEQUENCE "users_organizations_organization_id_seq";--> statement-breakpoint
ALTER TABLE "users_organizations" ALTER COLUMN "organization_id" SET DATA TYPE bigint USING "organization_id"::bigint;--> statement-breakpoint
ALTER TABLE "chart_of_accounts" ADD CONSTRAINT "uniq_organization_id_code" UNIQUE("organization_id","code");--> statement-breakpoint
CREATE INDEX "idx_organization_id_account_type" ON "chart_of_accounts" ("organization_id","account_type");--> statement-breakpoint
CREATE INDEX "idx_organization_id_extension" ON "filemanagers" ("organization_id","storage","extension");--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_organization_id_name" ON "categories" ("organization_id","name") WHERE ("deleted_at" is null);--> statement-breakpoint
CREATE INDEX "idx_organization_id" ON "categories" ("organization_id");