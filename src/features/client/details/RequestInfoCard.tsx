import { services } from '../../landing/landingContent'
import { CalendarIcon, PinIcon } from '../home/RequestCard'
import { maxPriceLabel, requestBadge, requestLocation, requestTiming, timingBadge } from '../home/requestFilters'
import { postStatusLabel } from '../posts/postStatus'
import type { OwnedPost } from '../posts/posts.types'
import { pick } from '../../../shared/i18n/i18n'
import { SkeletonImage } from '../../../shared/ui/Skeleton'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

/** The service photo for a backend category slug, if the landing page has one. */
function servicePhoto(slug: string | undefined) {
  return slug ? services.find(service => service.slugs.includes(slug))?.photo : undefined
}

/** "معلومات الطلب": the request summary beside the offers. */
export function RequestInfoCard({ post, title, slug, now }: { post: OwnedPost; title: string; slug?: string; now: number }) {
  const photo = servicePhoto(slug)
  // Once a provider is chosen, show the same step as the provider card (e.g. "تم تعيين المزوّد", "المزوّد في الطريق").
  const badge = post.status === 'open' ? requestBadge(post, now) : { ...requestBadge(post, now), label: postStatusLabel(post, now) }
  const timing = timingBadge(post)
  const location = [requestLocation(post), post.exactAddress?.trim()].filter(Boolean).join(pick('، ', ', '))
  return (
    <article className="post-info">
      {photo && <SkeletonImage className="post-info-photo" src={photo} alt="" width={322} height={125} />}
      <div className="client-request-head post-info-head">
        <h3>{title}</h3>
        <div className="client-request-badges">
          <span className="client-badge client-badge-timing" data-tone={timing.tone}>{timing.label}</span>
          <span className="client-badge" data-tone={badge.tone} data-job-step={post.status === 'open' ? undefined : post.status}>{badge.label}</span>
        </div>
      </div>
      <p className="post-info-description">{post.description}</p>

      <div className="client-request-meta post-info-meta">
        <p><CalendarIcon />{requestTiming(post, now)}</p>
        <div className="client-request-row">
          {location ? <p><PinIcon />{location}</p> : <span />}
          <strong className="client-request-price" aria-label={maxPriceLabel(post.maxPrice)}>
            {price.format(post.maxPrice)}$
          </strong>
        </div>
      </div>
    </article>
  )
}
