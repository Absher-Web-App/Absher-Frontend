import { z } from 'zod'


const numeric = z.union([z.number(), z.string().regex(/^\d+(?:\.\d+)?$/)]).transform(Number).pipe(z.number().finite())
const photo = z.string().refine(value => {
  try {
    const url = new URL(value, 'https://absher.invalid')
    return (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') || /^https?:\/\//i.test(value)) &&
      ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}, 'Invalid profile photo URL.')

// Matches the current public profile adapter's provisional field names.
export const publicProviderProfileSchema = z.object({
  id: z.string().min(1), displayName: z.string(), city: z.string(),
  photoUrl: photo.nullable(), bio: z.string().nullable(),
  avgRating: numeric.pipe(z.number().min(0).max(5)).nullable(),
  completedJobsCount: numeric.pipe(z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)),
})
