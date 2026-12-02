import { z } from 'zod'

export const profileUpdateSchema = z.object({ bio: z.string().trim().max(500) })
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>
