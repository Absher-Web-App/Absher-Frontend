import { useState } from 'react'
import { useProviderProfile } from '../../features/client/providers/providers.queries.ts'
import { providerSource } from '../../features/client/clientSources'
import { useParams } from 'react-router'
import { ContentSkeleton } from '../../shared/ui/Skeleton'


export function ProviderProfilePage() {
  const { providerId = '' } = useParams()
  const query = useProviderProfile(providerId, providerSource)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)

  if (query.isPending) {
    return <section><ContentSkeleton label="Loading provider profile…" rows={1} /></section>
  }

  if (query.isError) {
    return (
      <section>
        <p role="alert">Could not load provider profile.</p>
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? 'Retrying…' : 'Retry'}
        </button>
      </section>
    )
  }

  const profile = query.data
  if (!profile) {
    return <section><h1>Provider profile not found</h1></section>
  }

  const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile

  return (
    <section>
      <h1>{displayName}</h1>
      {photoUrl && photoUrl !== failedPhotoUrl ? (
        <img
          src={photoUrl}
          alt={`Profile photo of ${displayName}`}
          width={128}
          height={128}
          loading="lazy"
          decoding="async"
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
    </section>
  )
}
