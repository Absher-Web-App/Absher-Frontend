import { canSeeClientContact } from './my-offers.api.ts'
import type { MyOffer, OfferPostSummary } from './offers.types.ts'

/**
 * What an offer means to the provider right now. It combines the offer status
 * with its post status, because "accepted" alone does not say whether the job
 * is still running, finished, or out of date in the cache.
 */
export type OfferView =
  | 'awaiting_client'      // pending, post still open and not expired
  | 'post_closed'          // pending, but the post expired, was cancelled or went to someone else
  | 'active_job'           // accepted, post assigned / on_the_way / in_progress
  | 'job_completed'        // accepted, post completed
  | 'not_selected'         // rejected: client chose another offer or cancelled the open post
  | 'cancelled_by_client'  // accepted earlier, then the client cancelled and reopened the post
  | 'withdrawn'            // read-only: the database allows it, but withdrawing is not a feature yet
  | 'out_of_sync'          // combination the backend should never produce; refetch

/** Dashboard grouping: current work, waiting offers, and history. */
export type OfferGroup = 'active' | 'pending' | 'history'

export interface OfferStatusInfo {
  view: OfferView
  group: OfferGroup
  label: string
  description: string
  /** Data is probably stale (e.g. a client action happened elsewhere); refetch instead of acting. */
  shouldRefetch: boolean
  canSeeClientContact: boolean
  /** Locked off until the UX-1 product decision approves offer editing/withdrawal. */
  canEdit: false
  canWithdraw: false
}

const views: Record<OfferView, { group: OfferGroup; label: string; description: string }> = {
  awaiting_client: { group: 'pending', label: 'Waiting for client', description: 'The client has not chosen an offer yet.' },
  post_closed: { group: 'history', label: 'Post closed', description: 'This post is no longer accepting offers.' },
  active_job: { group: 'active', label: 'Active job', description: 'The client chose your offer. The payment is held until the job is completed.' },
  job_completed: { group: 'history', label: 'Completed', description: 'The client marked this job as done.' },
  not_selected: { group: 'history', label: 'Not selected', description: 'The client chose another offer or cancelled the post.' },
  cancelled_by_client: { group: 'history', label: 'Cancelled by client', description: 'The client cancelled after choosing you. Any payout follows the cancellation rules.' },
  withdrawn: { group: 'history', label: 'Withdrawn', description: 'This offer was withdrawn.' },
  out_of_sync: { group: 'history', label: 'Updating…', description: 'This offer changed. Refresh to see its current state.' },
}

/** True when the post can no longer take offers because its ASAP window ended. */
export function isPostExpired(post: Pick<OfferPostSummary, 'status' | 'timingType' | 'expiresAt'>, now: number) {
  if (post.status === 'expired') return true
  return post.status === 'open' && post.timingType === 'asap' &&
    post.expiresAt !== null && Date.parse(post.expiresAt) <= now
}

export function getOfferView(offer: Pick<MyOffer, 'status' | 'post'>, now: number): OfferView {
  const { post } = offer
  switch (offer.status) {
    case 'pending':
      return post.status === 'open' && !isPostExpired(post, now) ? 'awaiting_client' : 'post_closed'
    case 'accepted':
      if (canSeeClientContact('accepted', post.status)) return 'active_job'
      return post.status === 'completed' ? 'job_completed' : 'out_of_sync'
    case 'rejected':
      return 'not_selected'
    case 'cancelled':
      return 'cancelled_by_client'
    case 'withdrawn':
      return 'withdrawn'
  }
}

export function getOfferStatusInfo(offer: Pick<MyOffer, 'status' | 'post'>, now: number = Date.now()): OfferStatusInfo {
  const view = getOfferView(offer, now)
  return {
    view,
    ...views[view],
    // Expiry leaves pending offers pending, but accepting another offer or
    // cancelling the post rejects them in the same transaction. Seeing
    // "pending" on such a post means the cache is behind the backend.
    shouldRefetch: view === 'out_of_sync' ||
      (view === 'post_closed' && offer.post.status !== 'open' && offer.post.status !== 'expired'),
    canSeeClientContact: view === 'active_job',
    canEdit: false,
    canWithdraw: false,
  }
}

/** Splits a page of offers into dashboard groups, keeping the backend order. */
export function groupOffers<T extends Pick<MyOffer, 'status' | 'post'>>(offers: readonly T[], now: number = Date.now()) {
  const groups: Record<OfferGroup, T[]> = { active: [], pending: [], history: [] }
  for (const offer of offers) groups[getOfferStatusInfo(offer, now).group].push(offer)
  return groups
}
