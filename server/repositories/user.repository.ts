import { db } from "../database"
import { User } from "../database/schema"

const findById = async (id: number): Promise<User|null> => {
	const user = await db.query.users.findFirst({
		where: {
			id: {
				eq: id
			}
		},
	})

	return user || null
}

const findByEmail = async (email: string): Promise<User|null> => {
	const user = await db.query.users.findFirst({
		where: {
			email: {
				eq: email
			}
		},
	})

	return user || null
}

export default {
	findById,
	findByEmail,
}
