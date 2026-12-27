CREATE TABLE "countries" (
	"id" bigserial PRIMARY KEY,
	"name" varchar(255) NOT NULL,
	"code_iso" varchar(3) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currencies" (
	"id" bigserial PRIMARY KEY,
	"name" varchar(255) NOT NULL,
	"code_iso" varchar(5) NOT NULL,
	"symbol" varchar(5) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
