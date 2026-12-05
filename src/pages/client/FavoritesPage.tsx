import { useState } from 'react'
import { Link } from 'react-router'
import { FavoriteButton, HeartIcon } from '../../features/client/favorites/FavoriteButton'
import { useFavorites, type FavoriteProvider } from '../../features/client/favorites/favorites.store'
import { PinIcon } from '../../features/client/home/RequestCard'
import { StarIcon } from '../../features/landing/components/LandingIcons'
import { useLang } from '../../shared/i18n/i18n'
import { BriefcaseIcon, EmptyState, PageBody, PageHero, SectionHead } from '../../layouts/PageParts'
import '../../features/client/favorites/Favorites.css'

function FavoriteCard({ provider }: { provider: FavoriteProvider }) {
  const { tr } = useLang()
  const [photoFailed, setPhotoFailed] = useState(false)
  const { displayName, photoUrl, avgRating, completedJobsCount, city } = provider
  return (
    <li className="favorite-card">
      <div className="favorite-card-head">
        <span className="favorite-card-avatar" aria-hidden="true">
          {photoUrl && !photoFailed
            ? <img src={photoUrl} alt="" width={56} height={56} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
            : displayName.trim().charAt(0)}
        </span>
        <div>
          <h3 className="favorite-card-name">{displayName}</h3>
          {city && <p className="favorite-card-city"><PinIcon />{city}</p>}
        </div>
      </div>
      <p className="favorite-card-meta">
        <span className="favorite-card-rating">
          <StarIcon filled size={16} />{avgRating !== null && completedJobsCount > 0 ? avgRating.toFixed(1) : tr('جديد', 'New')}
        </span>
        <span><BriefcaseIcon />{tr(`${completedJobsCount} مهمة منجزة`, `${completedJobsCount} ${completedJobsCount === 1 ? 'task' : 'tasks'} done`)}</span>
      </p>
      <FavoriteButton provider={provider} />
      <Link className="landing-button landing-button-navy favorite-card-link" to={`/client/providers/${encodeURIComponent(provider.id)}`}>
        {tr('عرض الملف الشخصي', 'View profile')}
      </Link>
    </li>
  )
}

/** The client's favorite providers, saved from offers and provider profiles. */
export function FavoritesPage() {
  const { tr } = useLang()
  const { list } = useFavorites()

  return (
    <>
      <PageHero
        title={tr('المزودون المفضلون', 'Favorite providers')}
        subtitle={tr('مزودو الخدمة الذين أعجبك عملهم، في مكان واحد لتعود إليهم بسهولة.', 'The providers whose work you liked, in one place so you can find them again.')}
        back={{ to: '/client', label: tr('طلباتي', 'My requests') }}
      />

      <PageBody>
        {list.length === 0 ? (
          <EmptyState icon={<HeartIcon size={28} />} title={tr('لا يوجد مزودون في المفضلة بعد.', 'No favorite providers yet.')}>
            <p>{tr('اضغط على رمز القلب ♡ بجانب اسم المزوّد في العروض أو في ملفه الشخصي لإضافته هنا.',
              "Tap the heart ♡ next to a provider's name in their offer or on their profile to add them here.")}</p>
            <Link className="landing-button landing-button-navy" to="/client">{tr('عرض طلباتي', 'View my requests')}</Link>
          </EmptyState>
        ) : (
          <section aria-labelledby="favorites-title">
            <SectionHead id="favorites-title" title={tr(`المفضلة (${list.length})`, `Favorites (${list.length})`)} />
            <p className="favorites-note">{tr('تُحفظ قائمة المفضلة على هذا الجهاز.', 'Your favorites are saved on this device.')}</p>
            <ul className="favorites-grid">
              {list.map(provider => <FavoriteCard key={provider.id} provider={provider} />)}
            </ul>
          </section>
        )}
      </PageBody>
    </>
  )
}
