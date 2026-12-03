import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { publicProviderProfileSchema } from '../../../shared/model/publicProviderProfile.ts'

const verificationSchema = z.object({
  verificationStatus: z.enum(['unverified', 'pending', 'verified', 'rejected']),
  hasIdDocument: z.boolean(),
  verificationRejectionReason: z.string().nullable(),
})

export type Verification = z.infer<typeof verificationSchema>
export type ProviderProfile = z.infer<typeof publicProviderProfileSchema>

const ownProviderProfileSchema = publicProviderProfileSchema.extend({ verification: verificationSchema })
export type OwnProviderProfile = z.infer<typeof ownProviderProfileSchema>

const myProviderProfileResponseSchema = verificationSchema.extend({
  userId: publicProviderProfileSchema.shape.id,
  fullName: publicProviderProfileSchema.shape.displayName,
  avatarUrl: publicProviderProfileSchema.shape.photoUrl,
  city: publicProviderProfileSchema.shape.city,
  bio: publicProviderProfileSchema.shape.bio,
  avgRating: publicProviderProfileSchema.shape.avgRating,
  completedJobsCount: publicProviderProfileSchema.shape.completedJobsCount,
})

export function parseProviderProfile(value: unknown, profileId: string): ProviderProfile {
  const result = publicProviderProfileSchema.safeParse(value)
  if (!result.success || result.data.id !== profileId) {
    throw new ApiError('The gateway returned an invalid provider profile.', { kind: 'invalid-response' })
  }
  return result.data
}

export function parseMockOwnProviderProfile(value: unknown, profileId: string): OwnProviderProfile {
  const result = ownProviderProfileSchema.safeParse(value)
  if (!result.success || result.data.id !== profileId) {
    throw new ApiError('The mock returned an invalid provider profile.', { kind: 'invalid-response' })
  }
  return result.data
}

export function parseOwnProviderProfile(value: unknown, accountId: string): OwnProviderProfile {
  const result = myProviderProfileResponseSchema.safeParse(value)
  if (!result.success || result.data.userId !== accountId) {
    throw new ApiError('The gateway returned an invalid provider profile.', { kind: 'invalid-response' })
  }
  const { userId, fullName, avatarUrl, city, bio, avgRating, completedJobsCount,
    verificationStatus, hasIdDocument, verificationRejectionReason } = result.data
  return {
    id: userId, displayName: fullName, photoUrl: avatarUrl, city, bio, avgRating, completedJobsCount,
    verification: { verificationStatus, hasIdDocument, verificationRejectionReason },
  }
}
