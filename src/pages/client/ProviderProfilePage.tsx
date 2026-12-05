import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { FavoriteButton } from '../../features/client/favorites/FavoriteButton'
import { useProviderProfile } from '../../features/client/providers/providers.queries.ts'
import { providerSource } from '../../features/client/clientSources'
import { PinIcon } from '../../features/client/home/RequestCard'
import { StarIcon } from '../../features/landing/components/LandingIcons'
import { useLang } from '../../shared/i18n/i18n'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { BriefcaseIcon, EmptyState, PageBody, PageHero, Stars, StatTile, UserIcon } from '../../layouts/PageParts'

export function ProviderProfilePage() {
  const { tr } = useLang()
  const { providerId = '' } = useParams()
  const navigate = useNavigate()
  const query = useProviderProfile(providerId, providerSource)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)
  const profile = query.data

  const hero = (
    <PageHero
      title={tr('ملف مزوّد الخدمة', 'Provider profile')}
      subtitle={tr('تعرّف على المزوّد قبل اعتماد عرضه.', 'Get to know the provider before accepting their offer.')}
      back={{ to: '/client', label: tr('طلباتي', 'My requests') }}
      actions={
        <button type="button" className="landing-button app-hero-ghost" onClick={() => navigate(-1)}>
          {tr('العودة للعروض', 'Back to offers')}
        </button>
      }
    />
  )

  if (query.isPending) {
    return <>{hero}<PageBody><ContentSkeleton label={tr('جارٍ تحميل ملف المزوّد…', "Loading the provider's profile…")} rows={1} /></PageBody></>
  }

  if (query.isError) {
    return (
      <>
        {hero}
        <PageBody>
          <EmptyState role="alert" title={tr('تعذّر تحميل ملف المزوّد.', "Couldn't load the provider's profile.")}>
            <button type="button" className="landing-button landing-button-navy" disabled={query.isFetching} onClick={() => void query.refetch()}>
              {query.isFetching ? tr('جارٍ إعادة المحاولة…', 'Retrying…') : tr('إعادة المحاولة', 'Try again')}
            </button>
          </EmptyState>
        </PageBody>
      </>
    )
  }

  if (!profile) {
    return <>{hero}<PageBody><EmptyState icon={<UserIcon />} title={tr('لم يتم العثور على ملف المزوّد', 'Provider profile not found')} /></PageBody></>
  }

  const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile
  const showPhoto = photoUrl && photoUrl !== failedPhotoUrl

  return (
    <>
      {hero}
      <PageBody className="app-narrow">
        <section className="app-profile" aria-label={tr(`ملف ${displayName}`, `${displayName}'s profile`)}>
          <span className="app-avatar">
            {showPhoto ? (
              <img
                src={photoUrl}
                alt={tr(`صورة ${displayName}`, `Photo of ${displayName}`)}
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
          <FavoriteButton provider={profile} variant="label" />
          {!showPhoto && <p className="app-profile-photo-note">{tr('لا توجد صورة شخصية', 'No profile photo')}</p>}
        </section>

        <div className="app-stat-grid">
          <StatTile icon={<StarIcon filled />} tone="amber" label={tr('متوسط التقييم', 'Average rating')} value={avgRating === null ? tr('بلا تقييم بعد', 'No ratings yet') : `${avgRating} / 5`} />
          <StatTile icon={<BriefcaseIcon />} tone="lime" label={tr('المهام المنجزة', 'Completed tasks')} value={completedJobsCount} />
          <StatTile icon={<PinIcon />} tone="sky" label={tr('المدينة', 'City')} value={city} />
        </div>

        <section className="app-card" aria-labelledby="provider-bio-title">
          <h2 id="provider-bio-title" className="app-card-title"><UserIcon />{tr('نبذة عن المزوّد', 'About the provider')}</h2>
          <p className="app-bio">{bio ?? tr('لم يُضف المزوّد نبذة بعد.', "The provider hasn't added a bio yet.")}</p>
        </section>
      </PageBody>
    </>
  )
}
