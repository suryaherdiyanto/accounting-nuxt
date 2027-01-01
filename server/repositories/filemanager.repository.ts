import { and, eq } from "drizzle-orm";
import { db } from "../database";
import { fileManagers, type FileManager, type NewFileManager } from "../database/schema";

const findByIdAndOrganizationId = async (organizationId: number, id: number): Promise<FileManager | null> => {
	const result = await db.query.fileManagers.findFirst({
		where: {
			id: id,
			organizationId: organizationId
		}
	});

	return result || null;
}

// organizationId comes from the `organizationId` argument, so callers don't pass it in the data
const create = async (organizationId: number, data: Omit<NewFileManager, "organizationId">): Promise<FileManager | null> => {
	const result = await db.insert(fileManagers).values({ ...data, organizationId }).returning();

	return result[0] || null;
}

// Hard delete, the table has no `deletedAt`
const remove = async (organizationId: number, id: number): Promise<void> => {
	await db.delete(fileManagers).where(and(eq(fileManagers.id, id), eq(fileManagers.organizationId, organizationId)));
}

export default {
	findByIdAndOrganizationId,
	create,
	remove
}
