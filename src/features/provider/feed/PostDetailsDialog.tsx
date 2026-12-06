import { useEffect, useRef } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import asapIcon from '../../../assets/provider/icon-asap.svg'
import offersIcon from '../../../assets/provider/icon-offers.png'
import type { PublicPost } from './feed.types'
import { feedTiming } from './feedDisplay'
import '../offers/OfferDialog.css'
import './PostDetailsDialog.css'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)
const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4m8-4v4" />
  </svg>
)

/** "عرض التفاصيل" popup opened from a provider feed card. Only public post fields are shown. */
export function PostDetailsDialog({ post, title, now, onClose, onOffer }: {
  post: PublicPost; title: string; now: number; onClose: () => void; onOffer: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { tr } = useLang()
  const amount = price.format(Number(post.maxPrice))
  const place = [post.city.trim(), post.area.trim()].filter(Boolean)

  useEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut the popup at once.
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])

  return (
    <dialog ref={dialog} className="offer-dialog post-dialog" aria-labelledby={`post-dialog-${post.id}`}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="post-dialog-body">
        <header className="post-dialog-head">
          <h2 id={`post-dialog-${post.id}`}>{title}</h2>
          <button type="button" className="post-dialog-close" onClick={onClose} aria-label={tr('إغلاق', 'Close')}>
            <CloseIcon />
          </button>
        </header>

        {post.description && <p className="post-dialog-text">{post.description}</p>}
        {place.length > 0 && (
          <p className="post-dialog-text post-dialog-place">
            {tr(
              `الموقع العام للطلب في ${place.join(' — ')}، وسيتم تزويد المزود المعتمد بالعنوان`,
              `General location: ${place.join(' — ')}. The exact address is shared with the approved provider.`,
            )}
          </p>
        )}

        <ul className="post-dialog-stats">
          <li>
            <span className="post-dialog-stat-label">{tr('السعر الأقصى', 'Maximum price')}</span>
            <strong dir="ltr">{amount} $</strong>
            <span className="post-dialog-stat-hint">{tr('الحد الأعلى لقيمة العرض', 'Highest offer allowed')}</span>
          </li>
          <li>
            <span className="post-dialog-stat-label">{tr('التوقيت', 'Timing')}</span>
            <strong>
              {post.timingType === 'asap' ? tr('فوري', 'ASAP') : tr('مجدول', 'Scheduled')}
              {post.timingType === 'asap' ? <img className="post-dialog-icon-dark" src={asapIcon} width={20} height={20} alt="" decoding="async" /> : <CalendarIcon />}
            </strong>
            <span className="post-dialog-stat-hint">{feedTiming(post, now)}</span>
          </li>
          <li>
            <span className="post-dialog-stat-label">{tr('العروض المقدمة', 'Offers made')}</span>
            <strong>{post.offersCount}<img src={offersIcon} width={25} height={10} alt="" decoding="async" /></strong>
            <span className="post-dialog-stat-hint">
              {post.offersCount === 0 ? tr('كن أول من يقدّم عرضًا', 'Be the first to offer') : tr('عروض من مزودين آخرين', 'From other providers')}
            </span>
          </li>
        </ul>

        <div className="post-dialog-actions">
          <button type="button" className="offer-dialog-button offer-dialog-button--primary" onClick={onOffer} autoFocus>
            {tr('تقديم عرض سعر', 'Make a price offer')}
          </button>
          <button type="button" className="offer-dialog-button offer-dialog-button--ghost" onClick={onClose}>
            {tr('إغلاق', 'Close')}
          </button>
        </div>
      </div>
    </dialog>
  )
}
