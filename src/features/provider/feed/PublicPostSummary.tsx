import { CalendarIcon, PinIcon } from '../../client/home/RequestCard'
import { TagIcon } from '../../../layouts/PageParts'
import type { PublicPost } from './feed.types'

export function PublicPostSummary({ post, title }: { post: PublicPost; title?: string }) {
  const date = post.timingType === 'asap' ? post.expiresAt : post.scheduledAt
  return (
    <article className="client-request app-post-summary">
      <div className="client-request-head">
        <h3>{title ?? post.category.nameEn}</h3>
        <div className="client-request-badges">
          <span className="client-badge client-badge-timing" data-tone={post.timingType}>{post.timingType === 'asap' ? 'بأسرع وقت' : 'مجدول'}</span>
        </div>
      </div>
      <p className="app-bio app-post-description">{post.description}</p>
      <div className="client-request-meta">
        <p><PinIcon />{post.city} · {post.area}</p>
        <p>
          <CalendarIcon />
          {post.timingType === 'asap' ? 'آخر موعد لاستقبال العروض' : 'موعد التنفيذ'}:{' '}
          {date && <time dateTime={date}>{new Date(date).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' })}</time>}
        </p>
        <div className="client-request-row">
          <p><TagIcon />{post.offersCount} {post.offersCount === 1 ? 'عرض' : 'عروض'}</p>
          <strong className="client-request-price">السعر الأقصى: {post.maxPrice}</strong>
        </div>
      </div>
    </article>
  )
}
