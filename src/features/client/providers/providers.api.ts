import type { ProviderProfileSource, PublicProviderProfile } from './providers.types.ts'

export async function fetchProviderProfile(
  source: ProviderProfileSource,
  providerId: string,
  signal: AbortSignal,
): Promise<PublicProviderProfile | null> {
  if (!providerId.trim()) {
    throw new Error('A provider ID is required.')
  }

  const profile = await source(providerId, signal)
  if (profile === null) {
    return null
  }

  // Copy only public fields before the profile enters the query cache.
  return {
    id: profile.id,
    displayName: profile.displayName,
    city: profile.city,
    bio: profile.bio,
    photoUrl: profile.photoUrl,
    avgRating: profile.avgRating,
    completedJobsCount: profile.completedJobsCount,
  }
}
