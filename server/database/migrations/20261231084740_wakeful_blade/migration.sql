-- The default only fills the rows that already exist, `db:seed:reference` replaces it with the real dial code
ALTER TABLE "countries" ADD COLUMN "dial_code" varchar(10) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "countries" ALTER COLUMN "dial_code" DROP DEFAULT;