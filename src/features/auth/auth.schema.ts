import { z } from 'zod'

const email = z.string().trim().toLowerCase().pipe(z.email())
export const loginSchema = z.object({ email, password: z.string().min(1) })
export const registrationSchema = loginSchema.extend({
  name: z.string().trim().min(1), phone: z.string().trim().min(1), city: z.string().trim().min(1), password: z.string().min(8),
})

export const maxIdImageBytes = 5 * 1024 * 1024
export const clientRegistrationSchema = registrationSchema.omit({ city: true }).extend({
  phone: z.string().regex(/^\+[1-9]\d{6,14}$/),
  idImage: z.file().min(1).max(maxIdImageBytes).refine(file => file.type.startsWith('image/')),
})
