import { lazy, Suspense, useState } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { requestLocation } from '../../client/home/requestFilters'
import { ArrowIcon } from '../../landing/components/LandingIcons'
import type { PublicPost } from './feed.types'
import { feedTiming, offersLabel } from './feedDisplay'
// The popup only opens on click, so its code loads then (prefetched on hover or focus).
const loadOfferDialog = () => import('../offers/OfferDialog')
const OfferDialog = lazy(() => loadOfferDialog().then(m => ({ default: m.OfferDialog })))
const loadDetailsDialog = () => import('./PostDetailsDialog')
const PostDetailsDialog = lazy(() => loadDetailsDialog().then(m => ({ default: m.PostDetailsDialog })))

const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4m8-4v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
  </svg>
)

const PinIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
)

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

/** One open post in the provider feed. Only public fields: no phone or exact address. */
export function FeedCard({ post, title, now }: { post: PublicPost; title: string; now: number }) {
  const location = requestLocation(post)
  const amount = price.format(Number(post.maxPrice))
  const [offering, setOffering] = useState(false)
  const [viewing, setViewing] = useState(false)
  const { tr } = useLang()
  return (
    <li className="client-request">
      <div className="client-request-head">
        <h3>{title}</h3>
        <div className="feed-badges">
          <span className="client-badge" data-tone={post.timingType === 'asap' ? 'active' : 'completed'}>
            {post.timingType === 'asap' ? tr('فوري', 'ASAP') : tr('مجدول', 'Scheduled')}
          </span>
          <span className="client-badge" data-tone="waiting">{offersLabel(post.offersCount)}</span>
        </div>
      </div>
      <p className="client-request-description">{post.description}</p>

      <div className="client-request-meta">
        <p><CalendarIcon />{feedTiming(post, now)}</p>
        <div className="client-request-row">
          {location ? <p><PinIcon />{location}</p> : <span />}
          <strong className="client-request-price" aria-label={tr(`السعر الأقصى ${amount} دولار`, `Maximum price: $${amount}`)}>{amount}$</strong>
        </div>
      </div>

      <div className="feed-card-actions">
        <button type="button" className="landing-button landing-button-navy client-request-button" aria-haspopup="dialog"
          onPointerEnter={() => void loadDetailsDialog()} onFocus={() => void loadDetailsDialog()} onClick={() => setViewing(true)}>
          {tr('عرض التفاصيل', 'View details')}
          <ArrowIcon />
        </button>
        <button type="button" className="landing-button feed-button-ghost client-request-button" aria-haspopup="dialog"
          onPointerEnter={() => void loadOfferDialog()} onFocus={() => void loadOfferDialog()} onClick={() => setOffering(true)}>
          {tr('تقديم عرض', 'Make an offer')}
        </button>
      </div>
      {viewing && (
        <Suspense fallback={null}>
          <PostDetailsDialog post={post} title={title} now={now} onClose={() => setViewing(false)}
            onOffer={() => { void loadOfferDialog(); setViewing(false); setOffering(true) }} />
        </Suspense>
      )}
      {offering && <Suspense fallback={null}><OfferDialog post={post} title={title} now={now} onClose={() => setOffering(false)} /></Suspense>}
    </li>
  )
}
