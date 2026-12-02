import { z } from 'zod'


const numeric = z.union([z.number(), z.string().regex(/^\d+(?:\.\d+)?$/)]).transform(Number).pipe(z.number().finite())
const photo = z.string().refine(value => {
  try {
    const url = new URL(value, 'https://absher.invalid')
    return (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') || /^https?:\/\//i.test(value)) &&
      ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}, 'Invalid profile photo URL.')

export const publicProviderProfileSchema = z.object({
  id: z.string().min(1), displayName: z.string(), city: z.string(),
  photoUrl: photo.nullable(), bio: z.string().nullable(),
  avgRating: numeric.pipe(z.number().min(0).max(5)).nullable(),
  completedJobsCount: numeric.pipe(z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)),
})

export const gatewayProviderProfileSchema = publicProviderProfileSchema.omit({ id: true, displayName: true, photoUrl: true })
  .extend({ userId: publicProviderProfileSchema.shape.id, fullName: z.string(), avatarUrl: photo.nullish(), bio: z.string().nullish() })
  .transform(({ userId, fullName, avatarUrl, bio, ...profile }) => ({
    ...profile, id: userId, displayName: fullName, photoUrl: avatarUrl ?? null, bio: bio ?? null,
  }))
