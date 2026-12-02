import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { publicProviderProfileSchema } from '../../../shared/model/publicProviderProfile.ts'

export type ProviderProfile = z.infer<typeof publicProviderProfileSchema>

export function parseProviderProfile(value: unknown, profileId: string): ProviderProfile {
  const result = publicProviderProfileSchema.safeParse(value)
  if (!result.success || result.data.id !== profileId) {
    throw new ApiError('The gateway returned an invalid provider profile.', { kind: 'invalid-response' })
  }
  return result.data
}
