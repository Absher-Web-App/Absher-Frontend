export interface PublicProviderProfile {
  id: string
  displayName: string
  city: string
  bio: string | null
  photoUrl: string | null
  avgRating: number | null
  completedJobsCount: number
}

// Sources translate a missing profile into null and throw on request failures.
export type ProviderProfileSource = (
  providerId: string,
  signal: AbortSignal,
) => Promise<PublicProviderProfile | null>
