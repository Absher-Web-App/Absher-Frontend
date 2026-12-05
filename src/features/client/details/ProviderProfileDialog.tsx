import { useEffect, useRef, useState } from 'react'
import { providerSource } from '../clientSources'
import { PinIcon } from '../home/RequestCard'
import { FavoriteButton } from '../favorites/FavoriteButton'
import { useProviderProfile } from '../providers/providers.queries'
import { StarIcon } from '../../landing/components/LandingIcons'
import { useLang } from '../../../shared/i18n/i18n'
import { Skeleton } from '../../../shared/ui/Skeleton'
import { BriefcaseIcon, SearchIcon, Stars, TagIcon, UserIcon } from '../../../layouts/PageParts'
import type { PostOffer } from '../offers/offers.types'
import './ProviderProfileDialog.css'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)
const WarningIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3 2 20h20Z" /><path d="M12 10v4M12 17h.01" strokeLinecap="round" />
  </svg>
)

/** "ملف مزوّد الخدمة" popup opened from an offer card, with the offer's accept action at its foot. */
export function ProviderProfileDialog({ offer, canAccept, disabled, onAccept, onClose }: {
  offer: PostOffer
  canAccept: boolean
  disabled: boolean
  onAccept: () => void
  onClose: () => void
}) {
  const { tr } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const query = useProviderProfile(offer.provider.id, providerSource)
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null)
  const titleId = `provider-dialog-${offer.id}`

  useEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut the popup at once.
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])

  const profile = query.data
  const notFound = query.isSuccess && !profile
  const offerPrice = `${price.format(offer.offeredPrice)}$`

  let body
  let footer
  if (query.isPending) {
    body = (
      <div className="provider-dialog-loading" role="status" aria-label={tr('جارٍ تحميل ملف المزوّد…', "Loading the provider's profile…")}>
        <div className="provider-dialog-identity">
          <Skeleton style={{ width: 72, height: 72, borderRadius: 16 }} />
          <div style={{ flex: 1 }}>
            <Skeleton style={{ width: '45%', height: 22 }} />
            <Skeleton style={{ width: '30%', height: 14, marginTop: 10 }} />
          </div>
        </div>
        <Skeleton style={{ width: '100%', height: 96, borderRadius: 12 }} />
        <Skeleton style={{ width: '100%', height: 80, borderRadius: 12 }} />
      </div>
    )
  } else if (query.isError) {
    body = (
      <div className="provider-dialog-state" role="alert">
        <span className="provider-dialog-state-icon" data-tone="error"><WarningIcon /></span>
        <h3>{tr('تعذّر تحميل بيانات مزوّد الخدمة', "Couldn't load the provider's details")}</h3>
        <p>{tr('حدث خطأ أثناء جلب الملف الشخصي. تحقّق من اتصالك ثم حاول مجددًا.', 'Something went wrong while fetching the profile. Check your connection and try again.')}</p>
        <button type="button" className="provider-dialog-button provider-dialog-button--primary" disabled={query.isFetching}
          onClick={() => void query.refetch()}>
          {query.isFetching ? tr('جارٍ إعادة المحاولة…', 'Retrying…') : tr('إعادة المحاولة', 'Try again')}
        </button>
      </div>
    )
  } else if (!profile) {
    body = (
      <div className="provider-dialog-state" role="status">
        <span className="provider-dialog-state-icon" data-tone="empty"><SearchIcon /></span>
        <h3>{tr('لم يتم العثور على ملف المزوّد', 'Provider profile not found')}</h3>
        <p>{tr('قد يكون الحساب غير متاح حاليًا. يمكنك العودة إلى قائمة العروض واختيار مزوّد آخر.', 'The account may be unavailable right now. You can go back to the offers and choose another provider.')}</p>
      </div>
    )
    footer = (
      <button type="button" className="provider-dialog-button provider-dialog-button--primary" onClick={onClose} autoFocus>
        {tr('إغلاق والعودة للعروض', 'Close and back to offers')}
      </button>
    )
  } else {
    const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile
    const showPhoto = photoUrl && photoUrl !== failedPhotoUrl
    body = (
      <>
        <section className="provider-dialog-identity" aria-label={tr(`ملف ${displayName}`, `${displayName}'s profile`)}>
          <span className="provider-dialog-avatar">
            {showPhoto ? (
              <img src={photoUrl} alt={tr(`صورة ${displayName}`, `Photo of ${displayName}`)} width={72} height={72} loading="lazy" decoding="async"
                referrerPolicy="no-referrer" onError={() => setFailedPhotoUrl(photoUrl)} />
            ) : displayName.trim().charAt(0)}
          </span>
          <div>
            <p className="provider-dialog-name">{displayName}</p>
            <p className="provider-dialog-meta">
              <span><PinIcon />{city}</span>
              {avgRating !== null && <span><Stars rating={avgRating} /></span>}
            </p>
          </div>
          <FavoriteButton provider={profile} className="provider-dialog-favorite" />
        </section>

        <div className="provider-dialog-stats">
          <div className="provider-dialog-stat" data-tone="amber">
            <span className="provider-dialog-stat-label"><StarIcon filled size={16} />{tr('متوسط التقييم', 'Average rating')}</span>
            <strong>{avgRating === null ? tr('مزوّد جديد', 'New provider') : `${avgRating.toFixed(1)} / 5`}</strong>
            <small>{avgRating === null ? tr('لا توجد تقييمات بعد', 'No ratings yet') : tr('من تقييمات العملاء', 'From client ratings')}</small>
          </div>
          <div className="provider-dialog-stat" data-tone="lime">
            <span className="provider-dialog-stat-label"><BriefcaseIcon />{tr('المهام المنجزة', 'Completed tasks')}</span>
            <strong>{completedJobsCount}</strong>
            <small>{tr('مهمة منجزة بنجاح', 'Tasks completed successfully')}</small>
          </div>
          <div className="provider-dialog-stat" data-tone="sky">
            <span className="provider-dialog-stat-label"><TagIcon />{tr('سعر العرض الحالي', 'Current offer price')}</span>
            <strong>{offerPrice}</strong>
            <small>{tr('شامل تكلفة الخدمة', 'Includes the service cost')}</small>
          </div>
        </div>

        <section className="provider-dialog-bio" aria-labelledby={`${titleId}-bio`}>
          <h3 id={`${titleId}-bio`}><UserIcon />{tr('نبذة عن مزوّد الخدمة', 'About the provider')}</h3>
          <p>{bio ?? tr('لم يُضف المزوّد نبذة بعد.', "The provider hasn't added a bio yet.")}</p>
        </section>
      </>
    )
    footer = canAccept && (
      <button type="button" className="provider-dialog-button provider-dialog-button--accept" disabled={disabled} onClick={onAccept}>
        {tr(`اعتماد وقبول العرض (${offerPrice})`, `Accept offer (${offerPrice})`)}
      </button>
    )
  }

  return (
    <dialog ref={dialog} className="provider-dialog" aria-labelledby={titleId}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <header className="provider-dialog-head">
        <h2 id={titleId}>{tr('ملف مزوّد الخدمة', 'Provider profile')}</h2>
        <button type="button" className="provider-dialog-x" aria-label={tr('إغلاق', 'Close')} onClick={onClose}><CloseIcon /></button>
      </header>
      <div className="provider-dialog-body">{body}</div>
      <footer className="provider-dialog-foot">
        {footer}
        {!notFound && (
          <button type="button" className="provider-dialog-button provider-dialog-button--ghost" onClick={onClose}>{tr('إغلاق', 'Close')}</button>
        )}
      </footer>
    </dialog>
  )
}
