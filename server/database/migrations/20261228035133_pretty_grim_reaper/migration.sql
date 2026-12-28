ALTER TABLE "organizations" RENAME COLUMN "timezone" TO "timezone_id";--> statement-breakpoint
CREATE SEQUENCE "organizations_timezone_id_seq";--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "timezone_id" SET DEFAULT nextval('organizations_timezone_id_seq')--> statement-breakpoint
ALTER SEQUENCE "organizations_timezone_id_seq" OWNED BY "public"."organizations"."timezone_id";--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "timezone_id" SET DATA TYPE bigint USING "timezone_id"::bigint;