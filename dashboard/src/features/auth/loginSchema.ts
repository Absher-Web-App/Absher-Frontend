import { z } from 'zod'

/**
 * Messages are translation keys, not text: LoginForm resolves them with t() when it renders them,
 * so an error that is already on screen switches language together with the rest of the page.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'login.emailRequired')
    .email('login.emailInvalid'),
  // No trim on the password: spaces can be part of it.
  password: z.string().min(1, 'login.passwordRequired'),
})

export type LoginFormValues = z.infer<typeof loginSchema>
