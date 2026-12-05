import { useState } from 'react'
import { StarIcon } from '../../landing/components/LandingIcons'
import type { OfferStatus, PostOffer } from '../offers/offers.types'
import { ProviderProfileDialog } from './ProviderProfileDialog'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const statusLabels: Record<Exclude<OfferStatus, 'pending'>, string> = {
  accepted: 'عرض مقبول',
  rejected: 'عرض مرفوض',
  cancelled: 'عرض ملغى',
}

/** One provider offer, with accept and decline when the client can still choose. */
export function OfferCard({ offer, canDecide, disabled, onAccept, onDecline }: {
  offer: PostOffer
  canDecide: boolean
  disabled: boolean
  onAccept: () => void
  onDecline: () => void
}) {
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
            <button type="button" className="post-offer-name" aria-haspopup="dialog" onClick={() => setProfileOpen(true)}>{provider.displayName}</button>
            <p className="post-offer-stats">
              {rated
                ? <span className="post-offer-rating"><StarIcon filled size={16} />{provider.avgRating!.toFixed(1)}</span>
                : <span className="post-offer-rating">جديد</span>}
              <span>({provider.completedJobsCount} مهمة منجزة)</span>
            </p>
          </div>
        </div>
        <p className="post-offer-price">
          سعر العرض :<strong>{price.format(offer.offeredPrice)}$</strong>
        </p>
      </div>

      {profileOpen && (
        <ProviderProfileDialog offer={offer} canAccept={canAccept} disabled={disabled}
          onAccept={() => { setProfileOpen(false); onAccept() }} onClose={() => setProfileOpen(false)} />
      )}

      {canAccept ? (
        <div className="post-offer-actions">
          <button type="button" className="post-offer-decline" disabled={disabled} onClick={onDecline}>رفض العرض</button>
          <button type="button" className="post-offer-accept" disabled={disabled} onClick={onAccept}>قبول العرض</button>
        </div>
      ) : offer.status !== 'pending' && (
        <p className="post-offer-status" data-status={offer.status}>{statusLabels[offer.status]}</p>
      )}
    </li>
  )
}
