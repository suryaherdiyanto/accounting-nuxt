import { and, eq } from "drizzle-orm";
import { db } from "../database";
import { fileManagers, type FileManager, type NewFileManager } from "../database/schema";

// userId comes from the `userId` argument, so callers don't pass it in the data
const create = async (userId: number, data: Omit<NewFileManager, "userId">): Promise<FileManager | null> => {
	const result = await db.insert(fileManagers).values({ ...data, userId }).returning();

	return result[0] || null;
}

// Hard delete, the table has no `deletedAt`
const remove = async (userId: number, id: number): Promise<void> => {
	await db.delete(fileManagers).where(and(eq(fileManagers.id, id), eq(fileManagers.userId, userId)));
}

export default {
	create,
	remove
}
