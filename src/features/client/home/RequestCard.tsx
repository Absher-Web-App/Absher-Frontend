import { Link } from 'react-router'
import { ArrowIcon } from '../../landing/components/LandingIcons'
import { useLang } from '../../../shared/i18n/i18n'
import type { OwnedPostSummary } from '../posts/posts.types'
import { maxPriceLabel, requestBadge, requestLocation, requestTiming, timingBadge } from './requestFilters'

export const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4m8-4v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
  </svg>
)

export const PinIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
)

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

export function RequestCard({ post, title, now }: { post: OwnedPostSummary; title: string; now: number }) {
  const { tr } = useLang()
  const badge = requestBadge(post, now)
  const timing = timingBadge(post)
  const location = requestLocation(post)
  return (
    <li className="client-request">
      <div className="client-request-head">
        <h3>{title}</h3>
        <div className="client-request-badges">
          <span className="client-badge client-badge-timing" data-tone={timing.tone}>{timing.label}</span>
          <span className="client-badge" data-tone={badge.tone}>{badge.label}</span>
        </div>
      </div>
      <p className="client-request-description">{post.description}</p>

      <div className="client-request-meta">
        <p><CalendarIcon />{requestTiming(post, now)}</p>
        <div className="client-request-row">
          {location ? <p><PinIcon />{location}</p> : <span />}
          <strong className="client-request-price" aria-label={maxPriceLabel(post.maxPrice)}>
            {price.format(post.maxPrice)}$
          </strong>
        </div>
      </div>

      <Link className="landing-button landing-button-navy client-request-button" to={'/client/posts/' + encodeURIComponent(post.id)}>
        {tr('عرض التفاصيل', 'View details')}
        <ArrowIcon />
      </Link>
    </li>
  )
}
