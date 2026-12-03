import type { OwnedPostSummary } from '../posts/posts.types.ts'

export type RequestFilter = 'all' | 'active' | 'completed' | 'waiting' | 'cancelled'

export const requestFilters: { id: RequestFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'active', label: 'قيد التنفيذ' },
  { id: 'completed', label: 'مكتملة' },
  { id: 'waiting', label: 'بانتظار المزودين' },
  { id: 'cancelled', label: 'ملغية' },
]

export type BadgeTone = 'active' | 'waiting' | 'completed' | 'cancelled' | 'expired'

type StatusFields = Pick<OwnedPostSummary, 'status' | 'isExpired' | 'timingType' | 'expiresAt'>

function isExpired(post: StatusFields, now: number) {
  if (post.status !== 'open') return false
  if (post.isExpired) return true
  return post.timingType === 'asap' && post.expiresAt !== null && Date.parse(post.expiresAt) <= now
}

export function requestBadge(post: StatusFields, now: number): { tone: BadgeTone; label: string } {
  switch (post.status) {
    case 'open':
      return isExpired(post, now) ? { tone: 'expired', label: 'منتهية' } : { tone: 'waiting', label: 'قيد الانتظار' }
    case 'completed':
      return { tone: 'completed', label: 'مكتملة' }
    case 'cancelled':
      return { tone: 'cancelled', label: 'ملغية' }
    default:
      return { tone: 'active', label: 'قيد التنفيذ' }
  }
}

/** Expired open posts stay under "all" only: they no longer wait for providers. */
export function matchesFilter(post: StatusFields, filter: RequestFilter, now: number): boolean {
  if (filter === 'all') return true
  const tone = requestBadge(post, now).tone
  return filter === tone
}

export function timingBadge(post: Pick<OwnedPostSummary, 'timingType'>): { tone: 'scheduled' | 'asap'; label: string } {
  return post.timingType === 'scheduled' ? { tone: 'scheduled', label: 'مجدول' } : { tone: 'asap', label: 'فوري' }
}

const relative = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })

/** Arabic relative time, e.g. "خلال ساعتين" or "قبل 5 دقائق". */
export function relativeTime(target: number, now: number) {
  const minutes = Math.round((target - now) / 60_000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

export function requestTiming(post: Pick<OwnedPostSummary, 'timingType' | 'scheduledAt'>, now: number): string {
  if (post.timingType === 'asap' || !post.scheduledAt) return 'مطلوب بأسرع وقت ممكن'
  const at = Date.parse(post.scheduledAt)
  return at > now ? `مراد تنفيذه ${relativeTime(at, now)}` : `كان موعده ${relativeTime(at, now)}`
}

export function requestLocation(post: Pick<OwnedPostSummary, 'city' | 'area'>): string {
  return [post.city, post.area].map(part => part.trim()).filter(Boolean).join('-')
}
