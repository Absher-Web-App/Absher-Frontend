import { useEffect, useRef, useState } from 'react'
import { providerSource } from '../clientSources'
import { PinIcon } from '../home/RequestCard'
import { useProviderProfile } from '../providers/providers.queries'
import { StarIcon } from '../../landing/components/LandingIcons'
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
      <div className="provider-dialog-loading" role="status" aria-label="جارٍ تحميل ملف المزوّد…">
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
        <h3>تعذّر تحميل بيانات مزوّد الخدمة</h3>
        <p>حدث خطأ أثناء جلب الملف الشخصي. تحقّق من اتصالك ثم حاول مجددًا.</p>
        <button type="button" className="provider-dialog-button provider-dialog-button--primary" disabled={query.isFetching}
          onClick={() => void query.refetch()}>
          {query.isFetching ? 'جارٍ إعادة المحاولة…' : 'إعادة المحاولة'}
        </button>
      </div>
    )
  } else if (!profile) {
    body = (
      <div className="provider-dialog-state" role="status">
        <span className="provider-dialog-state-icon" data-tone="empty"><SearchIcon /></span>
        <h3>لم يتم العثور على ملف المزوّد</h3>
        <p>قد يكون الحساب غير متاح حاليًا. يمكنك العودة إلى قائمة العروض واختيار مزوّد آخر.</p>
      </div>
    )
    footer = (
      <button type="button" className="provider-dialog-button provider-dialog-button--primary" onClick={onClose} autoFocus>
        إغلاق والعودة للعروض
      </button>
    )
  } else {
    const { displayName, city, bio, photoUrl, avgRating, completedJobsCount } = profile
    const showPhoto = photoUrl && photoUrl !== failedPhotoUrl
    body = (
      <>
        <section className="provider-dialog-identity" aria-label={`ملف ${displayName}`}>
          <span className="provider-dialog-avatar">
            {showPhoto ? (
              <img src={photoUrl} alt={`صورة ${displayName}`} width={72} height={72} loading="lazy" decoding="async"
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
        </section>

        <div className="provider-dialog-stats">
          <div className="provider-dialog-stat" data-tone="amber">
            <span className="provider-dialog-stat-label"><StarIcon filled size={16} />متوسط التقييم</span>
            <strong>{avgRating === null ? 'مزوّد جديد' : `${avgRating.toFixed(1)} / 5`}</strong>
            <small>{avgRating === null ? 'لا توجد تقييمات بعد' : 'من تقييمات العملاء'}</small>
          </div>
          <div className="provider-dialog-stat" data-tone="lime">
            <span className="provider-dialog-stat-label"><BriefcaseIcon />المهام المنجزة</span>
            <strong>{completedJobsCount}</strong>
            <small>مهمة منجزة بنجاح</small>
          </div>
          <div className="provider-dialog-stat" data-tone="sky">
            <span className="provider-dialog-stat-label"><TagIcon />سعر العرض الحالي</span>
            <strong>{offerPrice}</strong>
            <small>شامل تكلفة الخدمة</small>
          </div>
        </div>

        <section className="provider-dialog-bio" aria-labelledby={`${titleId}-bio`}>
          <h3 id={`${titleId}-bio`}><UserIcon />نبذة عن مزوّد الخدمة</h3>
          <p>{bio ?? 'لم يُضف المزوّد نبذة بعد.'}</p>
        </section>
      </>
    )
    footer = canAccept && (
      <button type="button" className="provider-dialog-button provider-dialog-button--accept" disabled={disabled} onClick={onAccept}>
        اعتماد وقبول العرض ({offerPrice})
      </button>
    )
  }

  return (
    <dialog ref={dialog} className="provider-dialog" dir="rtl" lang="ar" aria-labelledby={titleId}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <header className="provider-dialog-head">
        <h2 id={titleId}>ملف مزوّد الخدمة</h2>
        <button type="button" className="provider-dialog-x" aria-label="إغلاق" onClick={onClose}><CloseIcon /></button>
      </header>
      <div className="provider-dialog-body">{body}</div>
      <footer className="provider-dialog-foot">
        {footer}
        {!notFound && (
          <button type="button" className="provider-dialog-button provider-dialog-button--ghost" onClick={onClose}>إغلاق</button>
        )}
      </footer>
    </dialog>
  )
}
