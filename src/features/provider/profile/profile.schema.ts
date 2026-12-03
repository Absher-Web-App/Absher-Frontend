import { z } from 'zod'

export const profileUpdateSchema = z.object({ bio: z.string().trim().max(500) })
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>

const verificationImageTypes = ['image/jpeg', 'image/png', 'image/webp']
export const verificationImageAccept = verificationImageTypes.join(',')
export const verificationFileSchema = z.file({ error: 'Choose an ID photo to upload.' })
  .mime(verificationImageTypes, 'Choose a JPEG, PNG, or WebP image.')
  .min(1, 'Choose an image that is not empty.')
  .max(5 * 1024 * 1024, 'Choose an image up to 5 MB.')
