import { useState } from 'react'
import { useProviderProfile } from '../../features/client/providers/providers.queries.ts'
import type { ProviderProfileSource } from '../../features/client/providers/providers.types.ts'

interface ProviderProfilePageProps {
  providerId: string
  source: ProviderProfileSource
}

export default function ProviderProfilePage({ providerId, source }: ProviderProfilePageProps) {
  const query = useProviderProfile(providerId, source)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)

  if (query.isPending) {
    return <main><p role="status">Loading provider profile…</p></main>
  }

  if (query.isError) {
    return (
      <main>
        <p role="alert">Could not load provider profile.</p>
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? 'Retrying…' : 'Retry'}
        </button>
      </main>
    )
  }

  const profile = query.data
  if (!profile) {
    return <main><h1>Provider profile not found</h1></main>
  }

  const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile

  return (
    <main>
      <h1>{displayName}</h1>
      {photoUrl && photoUrl !== failedPhotoUrl ? (
        <img
          src={photoUrl}
          alt={`Profile photo of ${displayName}`}
          width={128}
          height={128}
          onError={() => setFailedPhotoUrl(photoUrl)}
        />
      ) : (
        <p>No profile photo</p>
      )}
      <p>{bio ?? 'No bio provided.'}</p>
      <dl>
        <dt>City</dt>
        <dd>{city}</dd>
        <dt>Average rating</dt>
        <dd>{avgRating === null ? 'Unrated' : `${avgRating} / 5`}</dd>
        <dt>Completed jobs</dt>
        <dd>{completedJobsCount}</dd>
      </dl>
    </main>
  )
}
