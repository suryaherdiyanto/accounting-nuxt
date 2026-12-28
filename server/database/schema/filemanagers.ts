import { bigint, bigserial, index, pgEnum, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const storageEnum = pgEnum("storage_type", ["local", "s3", "gcs"]);

export const fileManagers = pgTable("filemanagers", {
	id: bigserial("id", { mode: "number" }).primaryKey(),
	filename: varchar("filename").notNull(),
	extension: varchar("extension").notNull(),
	size: bigint("size", { mode: "number" }).notNull(), // Size in bytes
	path: varchar("path").notNull(),
	storage: storageEnum("storage").notNull(),
	organizationId: bigint("organization_id", { mode: "number" }).notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
	index("idx_organization_id_extension").on(table.organizationId, table.storage, table.extension)
])

export type NewFileManager = typeof fileManagers.$inferInsert
export type FileManager = typeof fileManagers.$inferSelect
