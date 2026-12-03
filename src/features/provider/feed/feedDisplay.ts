import { relativeTime } from '../../client/home/requestFilters'
import type { PublicPost } from './feed.types'

/** ASAP posts show when offers close; scheduled posts show when the job is due. */
export function feedTiming(post: Pick<PublicPost, 'timingType' | 'expiresAt' | 'scheduledAt'>, now: number): string {
  if (post.timingType === 'asap') {
    return post.expiresAt ? `يُغلق استقبال العروض ${relativeTime(Date.parse(post.expiresAt), now)}` : 'مطلوب بأسرع وقت ممكن'
  }
  return post.scheduledAt ? `مراد تنفيذه ${relativeTime(Date.parse(post.scheduledAt), now)}` : 'موعد مجدول'
}

export function offersLabel(count: number): string {
  if (count === 0) return 'بانتظار العروض'
  if (count === 1) return 'عرض واحد'
  if (count === 2) return 'عرضان'
  return count <= 10 ? `${count} عروض` : `${count} عرضاً`
}
