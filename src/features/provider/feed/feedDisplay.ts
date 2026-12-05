import { pick } from '../../../shared/i18n/i18n'
import { relativeTime } from '../../client/home/requestFilters'
import type { PublicPost } from './feed.types'

/** ASAP posts show when offers close; scheduled posts show when the job is due. */
export function feedTiming(post: Pick<PublicPost, 'timingType' | 'expiresAt' | 'scheduledAt'>, now: number): string {
  if (post.timingType === 'asap') {
    if (!post.expiresAt) return pick('مطلوب بأسرع وقت ممكن', 'Needed as soon as possible')
    const when = relativeTime(Date.parse(post.expiresAt), now)
    return pick(`يُغلق استقبال العروض ${when}`, `Offers close ${when}`)
  }
  if (!post.scheduledAt) return pick('موعد مجدول', 'Scheduled')
  const when = relativeTime(Date.parse(post.scheduledAt), now)
  return pick(`مراد تنفيذه ${when}`, `Due ${when}`)
}

export function offersLabel(count: number): string {
  if (count === 0) return pick('بانتظار العروض', 'Awaiting offers')
  if (count === 1) return pick('عرض واحد', '1 offer')
  if (count === 2) return pick('عرضان', '2 offers')
  return count <= 10 ? pick(`${count} عروض`, `${count} offers`) : pick(`${count} عرضاً`, `${count} offers`)
}
