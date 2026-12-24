CREATE TABLE "filemanagers" (
	"id" bigserial PRIMARY KEY,
	"filename" varchar NOT NULL,
	"extension" varchar NOT NULL,
	"size" bigint NOT NULL,
	"path" varchar NOT NULL,
	"user_id" bigint NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_user_id_extension" ON "filemanagers" ("user_id","extension");