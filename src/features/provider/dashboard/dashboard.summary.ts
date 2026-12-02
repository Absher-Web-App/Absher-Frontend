import { ApiError } from '../../../shared/api/apiError.ts'
import { getOfferStatusInfo, groupOffers } from '../offers/offer-status.rules.ts'
import type { MyOffer, MyOffersPage } from '../offers/offers.types.ts'

/** How many recent offers the dashboard previews (same key as My Offers page 1, so the cache is shared). */
export const DASHBOARD_RECENT_OFFERS = 5

export interface RecentOffersSummary {
  /** All of the provider's offers, from the backend's `total`. */
  total: number
  /** The offers actually in this preview; counts below describe these only. */
  recent: MyOffer[]
  active: number
  pending: number
  history: number
  /** More offers exist than the preview shows. */
  hasMore: boolean
  needsRefresh: boolean
}

/**
 * Summarises the first page of GET /v1/offers/mine. There is no dashboard
 * endpoint, so group counts are honest about covering recent offers only.
 */
export function summarizeRecentOffers(page: MyOffersPage, now: number): RecentOffersSummary {
  const groups = groupOffers(page.items, now)
  return {
    total: page.total,
    recent: page.items,
    active: groups.active.length,
    pending: groups.pending.length,
    history: groups.history.length,
    hasMore: page.total > page.items.length,
    needsRefresh: page.items.some(offer => getOfferStatusInfo(offer, now).shouldRefetch),
  }
}

/** User-facing message for a failed provider read. */
export function describeLoadError(error: Error, what: string) {
  if (error instanceof ApiError) {
    if (error.details.kind === 'invalid-response') return `The server sent your ${what} in an unexpected format.`
    if (error.details.kind === 'network') return 'Could not reach the server. Check your connection and try again.'
    if (error.details.kind === 'http' && error.details.status === 403) return `You do not have permission to view these ${what}.`
  }
  return `Could not load your ${what}.`
}
