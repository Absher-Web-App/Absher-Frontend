import { useLang } from '../../../shared/i18n/i18n'
import type { Review } from '../landingContent'
import { StarIcon } from './LandingIcons'

function ReviewCard({ review, hidden }: { review: Review; hidden?: boolean }) {
  const { t, tr } = useLang()
  const name = t(review.name)
  return (
    <li className="landing-review" aria-hidden={hidden || undefined}>
      <div className="landing-review-head">
        <span className="landing-avatar" aria-hidden="true">{name.charAt(0)}</span>
        <div>
          <p className="landing-review-meta">{name} · {t(review.service)}</p>
          <p className="landing-review-comment">{t(review.comment)}</p>
        </div>
      </div>
      <div className="landing-review-foot">
        <span className="landing-rating">
          {tr(`${review.rating} نجوم`, `${review.rating} stars`)}
          <StarIcon filled size={18} />
        </span>
        <span className="landing-price" dir="ltr">{review.price}</span>
      </div>
    </li>
  )
}

/** A row of review cards that scrolls continuously. Rows alternate direction. */
export function ReviewsMarquee({ reviews, reverse = false }: { reviews: Review[]; reverse?: boolean }) {
  return (
    <div className="landing-marquee" data-reverse={reverse || undefined}>
      <ul className="landing-marquee-track">
        {reviews.map(review => <ReviewCard key={review.name.ar} review={review} />)}
        {/* A second copy makes the loop seamless. Screen readers skip it. */}
        {reviews.map(review => <ReviewCard key={`${review.name.ar}-copy`} review={review} hidden />)}
      </ul>
    </div>
  )
}
