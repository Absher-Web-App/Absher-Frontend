import type { Review } from '../landingContent'
import { StarIcon } from './LandingIcons'

function ReviewCard({ review, hidden }: { review: Review; hidden?: boolean }) {
  return (
    <li className="landing-review" aria-hidden={hidden || undefined}>
      <div className="landing-review-head">
        <span className="landing-avatar" aria-hidden="true">{review.name.charAt(0)}</span>
        <div>
          <p className="landing-review-meta">{review.name} · {review.service}</p>
          <p className="landing-review-comment">{review.comment}</p>
        </div>
      </div>
      <div className="landing-review-foot">
        <span className="landing-rating">
          {review.rating} نجوم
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
        {reviews.map(review => <ReviewCard key={review.name} review={review} />)}
        {/* A second copy makes the loop seamless. Screen readers skip it. */}
        {reviews.map(review => <ReviewCard key={`${review.name}-copy`} review={review} hidden />)}
      </ul>
    </div>
  )
}
