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
    return <section><ContentSkeleton label="جارٍ تحميل ملف المزوّد…" rows={1} /></section>
  }

  if (query.isError) {
    return (
      <section>
        <div className="alert alert--error" role="alert">
          <p>تعذّر تحميل ملف المزوّد.</p>
          <button
            type="button"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? 'جارٍ إعادة المحاولة…' : 'إعادة المحاولة'}
          </button>
        </div>
      </section>
    )
  }

  const profile = query.data
  if (!profile) {
    return <section><h1>لم يتم العثور على ملف المزوّد</h1></section>
  }

  const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile

  return (
    <section>
      <h1>{displayName}</h1>
      {photoUrl && photoUrl !== failedPhotoUrl ? (
        <img
          src={photoUrl}
          alt={`صورة ${displayName}`}
          width={128}
          height={128}
          loading="lazy"
          decoding="async"
          onError={() => setFailedPhotoUrl(photoUrl)}
        />
      ) : (
        <p>لا توجد صورة شخصية</p>
      )}
      <p>{bio ?? 'لم يُضف المزوّد نبذة بعد.'}</p>
      <dl>
        <dt>المدينة</dt>
        <dd>{city}</dd>
        <dt>متوسط التقييم</dt>
        <dd>{avgRating === null ? 'بلا تقييم بعد' : `${avgRating} / 5`}</dd>
        <dt>المهام المنجزة</dt>
        <dd>{completedJobsCount}</dd>
      </dl>
    </section>
  )
}
