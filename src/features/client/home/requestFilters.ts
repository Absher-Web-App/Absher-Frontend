import { intlLocale, pick, type Text } from '../../../shared/i18n/i18n.ts'
import type { OwnedPostSummary } from '../posts/posts.types.ts'

export type RequestFilter = 'all' | 'active' | 'completed' | 'waiting' | 'cancelled'

export const requestFilters: { id: RequestFilter; label: Text }[] = [
  { id: 'all', label: { ar: 'الكل', en: 'All' } },
  { id: 'active', label: { ar: 'قيد التنفيذ', en: 'In progress' } },
  { id: 'completed', label: { ar: 'مكتملة', en: 'Completed' } },
  { id: 'waiting', label: { ar: 'بانتظار المزودين', en: 'Awaiting providers' } },
  { id: 'cancelled', label: { ar: 'ملغية', en: 'Cancelled' } },
]

export type BadgeTone = 'active' | 'waiting' | 'completed' | 'cancelled' | 'expired'

type StatusFields = Pick<OwnedPostSummary, 'status' | 'isExpired' | 'timingType' | 'expiresAt'>

function isExpired(post: StatusFields, now: number) {
  if (post.status !== 'open') return false
  if (post.isExpired) return true
  return post.timingType === 'asap' && post.expiresAt !== null && Date.parse(post.expiresAt) <= now
}

function badgeTone(post: StatusFields, now: number): BadgeTone {
  switch (post.status) {
    case 'open':
      return isExpired(post, now) ? 'expired' : 'waiting'
    case 'completed':
      return 'completed'
    case 'cancelled':
      return 'cancelled'
    default:
      return 'active'
  }
}

const badgeLabels: Record<BadgeTone, Text> = {
  expired: { ar: 'منتهية', en: 'Expired' },
  waiting: { ar: 'قيد الانتظار', en: 'Pending' },
  completed: { ar: 'مكتملة', en: 'Completed' },
  cancelled: { ar: 'ملغية', en: 'Cancelled' },
  active: { ar: 'قيد التنفيذ', en: 'In progress' },
}

export function requestBadge(post: StatusFields, now: number): { tone: BadgeTone; label: string } {
  const tone = badgeTone(post, now)
  const label = badgeLabels[tone]
  return { tone, label: pick(label.ar, label.en) }
}

/** Expired open posts stay under "all" only: they no longer wait for providers. */
export function matchesFilter(post: StatusFields, filter: RequestFilter, now: number): boolean {
  if (filter === 'all') return true
  return filter === badgeTone(post, now)
}

export function timingBadge(post: Pick<OwnedPostSummary, 'timingType'>): { tone: 'scheduled' | 'asap'; label: string } {
  return post.timingType === 'scheduled'
    ? { tone: 'scheduled', label: pick('مجدول', 'Scheduled') }
    : { tone: 'asap', label: pick('فوري', 'ASAP') }
}

/** Relative time in the current language, e.g. "خلال ساعتين" / "in 2 hours" or "قبل 5 دقائق" / "5 minutes ago". */
export function relativeTime(target: number, now: number) {
  const relative = new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto' })
  const minutes = Math.round((target - now) / 60_000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

export function requestTiming(post: Pick<OwnedPostSummary, 'timingType' | 'scheduledAt'>, now: number): string {
  if (post.timingType === 'asap' || !post.scheduledAt) return pick('مطلوب بأسرع وقت ممكن', 'Needed as soon as possible')
  const at = Date.parse(post.scheduledAt)
  const when = relativeTime(at, now)
  return at > now ? pick(`مراد تنفيذه ${when}`, `Scheduled ${when}`) : pick(`كان موعده ${when}`, `Was due ${when}`)
}

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

/** Spoken form of a request's maximum price (the card shows "12$"). */
export function maxPriceLabel(value: number): string {
  const amount = price.format(value)
  return pick(`السعر الأقصى ${amount} دولار`, `Maximum price $${amount}`)
}

export function requestLocation(post: Pick<OwnedPostSummary, 'city' | 'area'>): string {
  return [post.city, post.area].map(part => part.trim()).filter(Boolean).join('-')
}
