import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { StarIcon } from '../../landing/components/LandingIcons'
import type { PostOffer } from '../offers/offers.types'
import './AcceptOfferDialog.css'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const Icon = ({ children }: { children: ReactNode }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const HandshakeIcon = () => (
  <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m11 17 2 2a1 1 0 1 0 3-3" /><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
    <path d="m21 3 1 11h-2" /><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" /><path d="M3 4h8" />
  </svg>
)
const LockIcon = () => <Icon><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icon>
const PhoneIcon = () => <Icon><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2" /></Icon>
const RefundIcon = () => <Icon><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 8v4l3 2" /></Icon>

/**
 * Confirms accepting an offer before any money is held. Replaces the browser's confirm box with
 * the site's own dialog, and spells out what accepting means: the hold, the contact details and
 * the cancellation rules.
 */
export function AcceptOfferDialog({ offer, onConfirm, onClose }: {
  offer: PostOffer
  onConfirm: () => void
  onClose: () => void
}) {
  const { lang, tr } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const [photoFailed, setPhotoFailed] = useState(false)
  const { provider } = offer
  const amount = `${price.format(offer.offeredPrice)}$`
  const rated = provider.completedJobsCount > 0 && provider.avgRating !== null

  useEffect(() => {
    const element = dialog.current
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut it at once.
    if (!element || element.open) return
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])

  return (
    <dialog ref={dialog} className="accept-dialog" aria-labelledby="accept-dialog-title" aria-describedby="accept-dialog-points"
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <span className="accept-dialog-icon" aria-hidden="true"><HandshakeIcon /></span>
      <h2 id="accept-dialog-title">{tr('تأكيد قبول العرض', 'Confirm the offer')}</h2>

      <div className="accept-dialog-offer">
        <span className="accept-dialog-avatar" aria-hidden="true">
          {provider.photoUrl && !photoFailed
            ? <img src={provider.photoUrl} alt="" width={48} height={48} decoding="async" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
            : provider.displayName.trim().charAt(0)}
        </span>
        <div className="accept-dialog-provider">
          <strong>{provider.displayName}</strong>
          <span>
            {rated ? <><StarIcon filled size={14} />{provider.avgRating!.toFixed(1)}</> : tr('مزوّد جديد', 'New provider')}
            {' · '}{tr(`${provider.completedJobsCount} مهمة منجزة`, `${provider.completedJobsCount} ${provider.completedJobsCount === 1 ? 'task' : 'tasks'} done`)}
          </span>
        </div>
        <div className="accept-dialog-price">
          <small>{tr('سعر العرض', 'Offer price')}</small>
          <strong dir="ltr">{amount}</strong>
        </div>
      </div>

      <ul id="accept-dialog-points" className="accept-dialog-points">
        <li><LockIcon /><span>{lang === 'ar'
          ? <>يُحجز مبلغ <bdi dir="ltr">{amount}</bdi> الآن، ويُحوَّل للمزوّد فقط بعد إنهائك للمهمة.</>
          : <><bdi dir="ltr">{amount}</bdi> is held now, and only paid to the provider after you complete the job.</>}</span></li>
        <li><PhoneIcon /><span>{tr('تظهر بيانات التواصل لكما، وتبدأ المحادثة مع المزوّد.', 'You both see each other\'s contact details, and the chat with the provider opens.')}</span></li>
        <li><RefundIcon /><span>
          {tr('الإلغاء قبل انطلاق المزوّد: استرداد كامل. بعد انطلاقه: 50% لك و50% للمزوّد. لا يمكن الإلغاء بعد بدء العمل.',
            'Cancel before the provider departs: full refund. After departure: 50% back to you, 50% to the provider. No cancelling once work starts.')}
        </span></li>
      </ul>

      <div className="accept-dialog-actions">
        <button type="button" className="accept-dialog-confirm" onClick={onConfirm}>
          {tr('تأكيد القبول', 'Confirm')} (<bdi dir="ltr">{amount}</bdi>)
        </button>
        <button type="button" className="accept-dialog-cancel" autoFocus onClick={onClose}>{tr('إلغاء', 'Cancel')}</button>
      </div>
    </dialog>
  )
}
