import type { OwnedPost, PostStatus } from './posts.types'

export type StatusFields = Pick<OwnedPost, 'status' | 'isExpired' | 'offersCount'> & Partial<Pick<OwnedPost, 'timingType' | 'expiresAt'>>

const labels: Record<Exclude<PostStatus, 'open'>, string> = {
  assigned: 'Provider Assigned',
  on_the_way: 'Provider On the Way',
  in_progress: 'Work in Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

function openAsapExpiry(post: StatusFields): number | undefined {
  if (post.status === 'open' && post.timingType === 'asap' && post.expiresAt) {
    return Date.parse(post.expiresAt)
  }
}

export function postStatusLabel(post: StatusFields, now: number): string {
  if (post.status !== 'open') return labels[post.status]
  const expiry = openAsapExpiry(post)
  if (post.isExpired || (expiry !== undefined && expiry <= now)) return 'Expired'
  return post.offersCount > 0 ? 'Offers Received' : 'Waiting for Providers'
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
