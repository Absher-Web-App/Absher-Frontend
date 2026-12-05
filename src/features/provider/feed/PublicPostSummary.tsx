import { CalendarIcon, PinIcon } from '../../client/home/RequestCard'
import { TagIcon } from '../../../layouts/PageParts'
import { useLang } from '../../../shared/i18n/i18n'
import type { PublicPost } from './feed.types'

export function PublicPostSummary({ post, title }: { post: PublicPost; title?: string }) {
  const { tr, locale } = useLang()
  const date = post.timingType === 'asap' ? post.expiresAt : post.scheduledAt
  return (
    <article className="client-request app-post-summary">
      <div className="client-request-head">
        <h3>{title ?? post.category.nameEn}</h3>
        <div className="client-request-badges">
          <span className="client-badge client-badge-timing" data-tone={post.timingType}>{post.timingType === 'asap' ? tr('بأسرع وقت', 'ASAP') : tr('مجدول', 'Scheduled')}</span>
        </div>
      </div>
      <p className="app-bio app-post-description">{post.description}</p>
      <div className="client-request-meta">
        <p><PinIcon />{post.city} · {post.area}</p>
        <p>
          <CalendarIcon />
          {post.timingType === 'asap' ? tr('آخر موعد لاستقبال العروض', 'Offers close') : tr('موعد التنفيذ', 'Scheduled for')}:{' '}
          {date && <time dateTime={date}>{new Date(date).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</time>}
        </p>
        <div className="client-request-row">
          <p><TagIcon />{post.offersCount} {post.offersCount === 1 ? tr('عرض', 'offer') : tr('عروض', 'offers')}</p>
          <strong className="client-request-price">{tr('السعر الأقصى:', 'Max price:')} <span dir="ltr">{post.maxPrice}</span></strong>
        </div>
      </div>
    </article>
  )
}
