import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'البريد الإلكتروني مطلوب')
    .email('صيغة البريد الإلكتروني غير صحيحة'),
  // No trim on the password: spaces can be part of it.
  password: z.string().min(1, 'كلمة السر مطلوبة'),
})

export type LoginFormValues = z.infer<typeof loginSchema>
