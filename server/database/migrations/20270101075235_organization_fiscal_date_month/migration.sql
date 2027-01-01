ALTER TABLE "organizations" ADD COLUMN "fiscal_date" smallint;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "fiscal_month" smallint;--> statement-breakpoint
-- The fiscal year of the existing organizations starts on the 1st of their start month
UPDATE "organizations" SET "fiscal_date" = 1, "fiscal_month" = "fiscal_month_start"::smallint;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "fiscal_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "fiscal_month" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_year_end";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_month_end";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_month_start";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_year_start";
