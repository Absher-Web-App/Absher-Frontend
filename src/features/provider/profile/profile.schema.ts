import { z } from 'zod'
import { pick } from '../../../shared/i18n/i18n.ts'

export const profileUpdateSchema = z.object({ bio: z.string().trim().max(500) })
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>

const verificationImageTypes = ['image/jpeg', 'image/png', 'image/webp']
export const verificationImageAccept = verificationImageTypes.join(',')
export const verificationFileSchema = z.file({ error: () => pick('اختر صورة هوية لرفعها.', 'Choose an ID photo to upload.') })
  .mime(verificationImageTypes, { error: () => pick('اختر صورة بصيغة JPEG أو PNG أو WebP.', 'Choose a JPEG, PNG, or WebP image.') })
  .min(1, { error: () => pick('اختر صورة غير فارغة.', 'Choose an image that is not empty.') })
  .max(5 * 1024 * 1024, { error: () => pick('اختر صورة لا يتجاوز حجمها 5 ميغابايت.', 'Choose an image up to 5 MB.') })
