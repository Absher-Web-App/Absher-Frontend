import { pick } from '../../../shared/i18n/i18n.ts'
import { isOpenPost, type PublicPost } from '../feed/feed.types.ts'
import type { OfferEligibility } from './offers.types.ts'

export function offerBlockReason(post: PublicPost, eligibility: OfferEligibility, now = Date.now()): string | null {
  if (!isOpenPost(post, now)) return pick('لم يعد هذا الطلب يستقبل عروضًا.', 'This post is no longer accepting offers.')
  if (eligibility.suspended) return pick('حسابك موقوف عن تقديم عروض جديدة.', 'Your account is suspended from submitting new offers.')
  if (eligibility.existingOffer?.status === 'cancelled') return pick('لا يمكنك تقديم عرض جديد على هذا الطلب بعد الإلغاء.', 'You cannot bid again after cancellation.')
  if (eligibility.existingOffer?.status === 'pending' || eligibility.existingOffer?.status === 'accepted') return pick('لديك عرض فعّال على هذا الطلب بالفعل.', 'You already have an active offer for this post.')
  return null
}
