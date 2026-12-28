import { z } from 'zod'

// Each file of an upload
export const uploadSchema = z.object({
	filename: z.string({ error: 'errors.file.nameRequired' }).trim().min(1, 'errors.file.nameRequired').max(255, 'errors.file.nameMax'),
})
