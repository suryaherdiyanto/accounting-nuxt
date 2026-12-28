CREATE TABLE "timezones" (
	"id" bigserial PRIMARY KEY,
	"name" varchar(100),
	"utc_offset" real,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
