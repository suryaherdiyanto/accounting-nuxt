ALTER TABLE "organizations" ADD COLUMN "fiscal_year_end" varchar(10) NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "fiscal_month_end" varchar(10) NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "fiscal_month_start" varchar(10) NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "fiscal_year_start" varchar(10) NOT NULL;