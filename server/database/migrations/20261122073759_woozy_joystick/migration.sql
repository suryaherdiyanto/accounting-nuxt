CREATE TYPE "account_type" AS ENUM('Assets', 'Liabilities', 'Equity', 'Income', 'Expenses');--> statement-breakpoint
CREATE TABLE "users" (
	"id" bigserial PRIMARY KEY,
	"email" varchar(255) NOT NULL UNIQUE,
	"remember_token" varchar(255),
	"verified_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "chart_of_accounts" (
	"id" bigserial PRIMARY KEY,
	"name" varchar NOT NULL,
	"code" varchar NOT NULL,
	"account_type" "account_type" NOT NULL,
	"balance_iso" bigint DEFAULT 0 NOT NULL,
	"balance" numeric DEFAULT '0' NOT NULL,
	"user_id" bigint NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "uniq_user_id_code" UNIQUE("user_id","code")
);
--> statement-breakpoint
CREATE INDEX "idx_users_email" ON "users" ("email");--> statement-breakpoint
CREATE INDEX "idx_user_id_account_type" ON "chart_of_accounts" ("user_id","account_type");