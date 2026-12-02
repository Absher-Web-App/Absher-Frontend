import { z } from 'zod'

const email = z.string().trim().toLowerCase().pipe(z.email())
export const loginSchema = z.object({ email, password: z.string().min(1) })
export const registrationSchema = loginSchema.extend({
  name: z.string().trim().min(1), phone: z.string().trim().min(1), city: z.string().trim().min(1), password: z.string().min(8),
})

export const clientRegistrationSchema = registrationSchema.extend({
  phone: z.string().regex(/^\+[1-9]\d{6,14}$/),
})
