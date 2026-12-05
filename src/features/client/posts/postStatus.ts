import { text, type Text } from '../../../shared/i18n/i18n.ts'
import type { OwnedPost, PostStatus } from './posts.types'

export type StatusFields = Pick<OwnedPost, 'status' | 'isExpired' | 'offersCount'> & Partial<Pick<OwnedPost, 'timingType' | 'expiresAt'>>

const labels: Record<Exclude<PostStatus, 'open'>, Text> = {
  assigned: { ar: 'تم تعيين المزوّد', en: 'Provider assigned' },
  on_the_way: { ar: 'المزوّد في الطريق', en: 'Provider on the way' },
  in_progress: { ar: 'العمل جارٍ', en: 'Work in progress' },
  completed: { ar: 'مكتمل', en: 'Completed' },
  cancelled: { ar: 'ملغى', en: 'Cancelled' },
}

const openLabels = {
  expired: { ar: 'منتهي', en: 'Expired' },
  offers: { ar: 'وصلت عروض', en: 'Offers received' },
  waiting: { ar: 'بانتظار المزودين', en: 'Waiting for providers' },
} satisfies Record<string, Text>

function openAsapExpiry(post: StatusFields): number | undefined {
  if (post.status === 'open' && post.timingType === 'asap' && post.expiresAt) {
    return Date.parse(post.expiresAt)
  }
}

/** An open post past its offer deadline (by the server's flag or the clock). */
export function isOpenPostExpired(post: StatusFields, now: number): boolean {
  if (post.status !== 'open') return false
  const expiry = openAsapExpiry(post)
  return post.isExpired || (expiry !== undefined && expiry <= now)
}

export function postStatusLabel(post: StatusFields, now: number): string {
  if (post.status !== 'open') return text(labels[post.status])
  if (isOpenPostExpired(post, now)) return text(openLabels.expired)
  return text(post.offersCount > 0 ? openLabels.offers : openLabels.waiting)
}

export function nextOpenExpiry(posts: readonly StatusFields[], now: number): number | undefined {
  let next: number | undefined
  for (const post of posts) {
    const expiry = openAsapExpiry(post)
    if (!post.isExpired && expiry !== undefined && expiry > now && (next === undefined || expiry < next)) {
      next = expiry
    }
  }
  return next
}
