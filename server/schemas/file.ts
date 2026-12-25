import { z } from 'zod'

// Each file of an upload
export const uploadSchema = z.object({
	filename: z.string({ error: 'Nama berkas wajib diisi' }).trim().min(1, 'Nama berkas wajib diisi').max(255, 'Nama berkas maksimal 255 karakter'),
})
