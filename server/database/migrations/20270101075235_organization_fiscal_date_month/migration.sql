ALTER TABLE "organizations" ADD COLUMN "fiscal_date" smallint;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "fiscal_month" smallint;--> statement-breakpoint
-- The fiscal year of the existing organizations ends on the last day of their end month, 28 for February
UPDATE "organizations" SET "fiscal_date" = EXTRACT(DAY FROM make_date(2001, "fiscal_month_end"::int, 1) + interval '1 month - 1 day'), "fiscal_month" = "fiscal_month_end"::smallint;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "fiscal_date" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "fiscal_month" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_year_end";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_month_end";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_month_start";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "fiscal_year_start";
