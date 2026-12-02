import { useExpiryClock } from '../../../shared/lib/useExpiryClock'
import type { PublicPost } from './feed.types'

/** Re-render and refetch at the next expiry, with no background polling. */
export function useFeedExpiry(posts: readonly PublicPost[], refetch: () => Promise<unknown>) {
  return useExpiryClock(now => Math.min(...posts
    .filter(post => post.status === 'open' && post.timingType === 'asap' && post.expiresAt && !post.isExpired)
    .map(post => Date.parse(post.expiresAt!)).filter(time => time > now)), refetch)
}
