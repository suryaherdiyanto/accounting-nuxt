import { z } from 'zod'

export const loginSchema = z.object({
	email: z.string({ error: 'Email wajib diisi' }).trim().toLowerCase().pipe(z.email('Format email tidak valid')),
})
