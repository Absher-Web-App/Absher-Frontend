import { isOpenPost, type PublicPost } from '../feed/feed.types.ts'
import type { OfferEligibility } from './offers.types.ts'

export function offerBlockReason(post: PublicPost, eligibility: OfferEligibility, now = Date.now()): string | null {
  if (!isOpenPost(post, now)) return 'This post is no longer accepting offers.'
  if (eligibility.suspended) return 'Your account is suspended from submitting new offers.'
  if (eligibility.existingOffer?.status === 'cancelled') return 'You cannot bid again after cancellation.'
  if (eligibility.existingOffer?.status === 'pending' || eligibility.existingOffer?.status === 'accepted') return 'You already have an active offer for this post.'
  return null
}
