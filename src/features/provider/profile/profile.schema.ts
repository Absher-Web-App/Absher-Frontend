import { z } from 'zod'

// Only bio editing is confirmed. No invented backend length limit or photo upload.
export const profileUpdateSchema = z.object({ bio: z.string().trim() })
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>
