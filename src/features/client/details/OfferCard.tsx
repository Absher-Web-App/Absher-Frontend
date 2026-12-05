import { lazy, Suspense, useState } from 'react'
import { StarIcon } from '../../landing/components/LandingIcons'
import { useLang, type Text } from '../../../shared/i18n/i18n'
import type { OfferStatus, PostOffer } from '../offers/offers.types'
import { FavoriteButton } from '../favorites/FavoriteButton'

// The popup only opens on click, so its code loads then (prefetched on hover or focus).
const loadProfileDialog = () => import('./ProviderProfileDialog')
const ProviderProfileDialog = lazy(() => loadProfileDialog().then(m => ({ default: m.ProviderProfileDialog })))

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const statusLabels: Record<Exclude<OfferStatus, 'pending'>, Text> = {
  accepted: { ar: 'عرض مقبول', en: 'Offer accepted' },
  rejected: { ar: 'عرض مرفوض', en: 'Offer declined' },
  cancelled: { ar: 'عرض ملغى', en: 'Offer cancelled' },
}

/** One provider offer, with accept and decline when the client can still choose. */
export function OfferCard({ offer, canDecide, disabled, onAccept, onDecline }: {
  offer: PostOffer
  canDecide: boolean
  disabled: boolean
  onAccept: () => void
  onDecline: () => void
}) {
  const { tr, t } = useLang()
  const { provider } = offer
  const [profileOpen, setProfileOpen] = useState(false)
  const canAccept = offer.status === 'pending' && canDecide
  const rated = provider.completedJobsCount > 0 && provider.avgRating
  return (
    <li className="post-offer" data-status={offer.status}>
      <div className="post-offer-head">
        <div className="post-offer-provider">
          {provider.photoUrl
            ? <img className="post-offer-avatar" src={provider.photoUrl} alt="" width={50} height={50} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            : <span className="post-offer-avatar" aria-hidden="true">{provider.displayName.trim().charAt(0)}</span>}
          <div>
            <button type="button" className="post-offer-name" aria-haspopup="dialog"
              onPointerEnter={() => void loadProfileDialog()} onFocus={() => void loadProfileDialog()} onClick={() => setProfileOpen(true)}>{provider.displayName}</button>
            <p className="post-offer-stats">
              {rated
                ? <span className="post-offer-rating"><StarIcon filled size={16} />{provider.avgRating!.toFixed(1)}</span>
                : <span className="post-offer-rating">{tr('جديد', 'New')}</span>}
              <span>({tr(`${provider.completedJobsCount} مهمة منجزة`, `${provider.completedJobsCount} ${provider.completedJobsCount === 1 ? 'task' : 'tasks'} completed`)})</span>
            </p>
          </div>
        </div>
        <div className="post-offer-side">
          <p className="post-offer-price">
            {tr('سعر العرض :', 'Offer price:')}<strong>{price.format(offer.offeredPrice)}$</strong>
          </p>
          <FavoriteButton provider={provider} />
        </div>
      </div>

      {profileOpen && (
        <Suspense fallback={null}>
          <ProviderProfileDialog offer={offer} canAccept={canAccept} disabled={disabled}
            onAccept={() => { setProfileOpen(false); onAccept() }} onClose={() => setProfileOpen(false)} />
        </Suspense>
      )}

      {canAccept ? (
        <div className="post-offer-actions">
          <button type="button" className="post-offer-decline" disabled={disabled} onClick={onDecline}>{tr('رفض العرض', 'Decline offer')}</button>
          <button type="button" className="post-offer-accept" disabled={disabled} onClick={onAccept}>{tr('قبول العرض', 'Accept offer')}</button>
        </div>
      ) : offer.status !== 'pending' && (
        <p className="post-offer-status" data-status={offer.status}>{t(statusLabels[offer.status])}</p>
      )}
    </li>
  )
}
