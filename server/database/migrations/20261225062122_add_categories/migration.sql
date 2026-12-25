CREATE TABLE "categories" (
	"id" bigserial PRIMARY KEY,
	"name" varchar(50) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" varchar(255),
	"user_id" bigint NOT NULL,
	CONSTRAINT "uniq_user_id_name" UNIQUE("user_id","name")
);
--> statement-breakpoint
CREATE INDEX "idx_user_id" ON "categories" ("user_id");