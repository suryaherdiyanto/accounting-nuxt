import { z } from 'zod'

export const loginSchema = z.object({
	email: z.string({ error: 'errors.auth.emailRequired' }).trim().toLowerCase().pipe(z.email('errors.auth.emailInvalid')),
})
