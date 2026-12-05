import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useProviderProfile } from '../../features/client/providers/providers.queries.ts'
import { providerSource } from '../../features/client/clientSources'
import { PinIcon } from '../../features/client/home/RequestCard'
import { StarIcon } from '../../features/landing/components/LandingIcons'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { BriefcaseIcon, EmptyState, PageBody, PageHero, Stars, StatTile, UserIcon } from '../../layouts/PageParts'

export function ProviderProfilePage() {
  const { providerId = '' } = useParams()
  const navigate = useNavigate()
  const query = useProviderProfile(providerId, providerSource)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)
  const profile = query.data

  const hero = (
    <PageHero
      title="ملف مزوّد الخدمة"
      subtitle="تعرّف على المزوّد قبل اعتماد عرضه."
      back={{ to: '/client', label: 'طلباتي' }}
      actions={
        <button type="button" className="landing-button app-hero-ghost" onClick={() => navigate(-1)}>
          العودة للعروض
        </button>
      }
    />
  )

  if (query.isPending) {
    return <>{hero}<PageBody><ContentSkeleton label="جارٍ تحميل ملف المزوّد…" rows={1} /></PageBody></>
  }

  if (query.isError) {
    return (
      <>
        {hero}
        <PageBody>
          <EmptyState role="alert" title="تعذّر تحميل ملف المزوّد.">
            <button type="button" className="landing-button landing-button-navy" disabled={query.isFetching} onClick={() => void query.refetch()}>
              {query.isFetching ? 'جارٍ إعادة المحاولة…' : 'إعادة المحاولة'}
            </button>
          </EmptyState>
        </PageBody>
      </>
    )
  }

  if (!profile) {
    return <>{hero}<PageBody><EmptyState icon={<UserIcon />} title="لم يتم العثور على ملف المزوّد" /></PageBody></>
  }

  const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile
  const showPhoto = photoUrl && photoUrl !== failedPhotoUrl

  return (
    <>
      {hero}
      <PageBody className="app-narrow">
        <section className="app-profile" aria-label={`ملف ${displayName}`}>
          <span className="app-avatar">
            {showPhoto ? (
              <img
                src={photoUrl}
                alt={`صورة ${displayName}`}
                width={128}
                height={128}
                loading="lazy"
                decoding="async"
                onError={() => setFailedPhotoUrl(photoUrl)}
              />
            ) : displayName.trim().charAt(0)}
          </span>
          <h2 className="app-profile-name">{displayName}</h2>
          <div className="app-profile-meta">
            <span><PinIcon />{city}</span>
            {avgRating !== null && <span><Stars rating={avgRating} /> {avgRating} / 5</span>}
          </div>
          {!showPhoto && <p className="app-profile-photo-note">لا توجد صورة شخصية</p>}
        </section>

        <div className="app-stat-grid">
          <StatTile icon={<StarIcon filled />} tone="amber" label="متوسط التقييم" value={avgRating === null ? 'بلا تقييم بعد' : `${avgRating} / 5`} />
          <StatTile icon={<BriefcaseIcon />} tone="lime" label="المهام المنجزة" value={completedJobsCount} />
          <StatTile icon={<PinIcon />} tone="sky" label="المدينة" value={city} />
        </div>

        <section className="app-card" aria-labelledby="provider-bio-title">
          <h2 id="provider-bio-title" className="app-card-title"><UserIcon />نبذة عن المزوّد</h2>
          <p className="app-bio">{bio ?? 'لم يُضف المزوّد نبذة بعد.'}</p>
        </section>
      </PageBody>
    </>
  )
}
