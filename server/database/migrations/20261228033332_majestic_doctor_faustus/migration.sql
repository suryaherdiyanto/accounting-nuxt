CREATE TABLE "business_sectors" (
	"id" bigserial PRIMARY KEY,
	"name" varchar NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" bigserial PRIMARY KEY,
	"name" varchar NOT NULL,
	"logo" text,
	"description" text,
	"sector_id" bigserial,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
