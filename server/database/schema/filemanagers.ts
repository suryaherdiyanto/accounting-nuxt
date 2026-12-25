import { bigint, bigserial, index, pgEnum, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const storageEnum = pgEnum("storage_type", ["local", "s3", "gcs"]);

export const fileManagers = pgTable("filemanagers", {
	id: bigserial("id", { mode: "number" }).primaryKey(),
	filename: varchar("filename").notNull(),
	extension: varchar("extension").notNull(),
	size: bigint("size", { mode: "number" }).notNull(), // Size in bytes
	path: varchar("path").notNull(),
	storage: storageEnum("storage").notNull(),
	userId: bigint("user_id", { mode: "number" }).notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
	updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
	index("idx_user_id_extension").on(table.userId, table.storage, table.extension)
])

export type NewFileManager = typeof fileManagers.$inferInsert
export type FileManager = typeof fileManagers.$inferSelect
