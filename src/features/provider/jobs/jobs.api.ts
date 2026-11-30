import { fetchMyOffers, MAX_MY_OFFERS_PAGE_SIZE } from '../offers/my-offers.api.ts'
import type { MyOffer, MyOffersSource } from '../offers/offers.types.ts'
import { isActiveJobStatus } from './jobs.rules.ts'
import type { ActiveJob, ActiveJobsResult } from './jobs.types.ts'

/** Safety cap: 10 pages × 50 = 500 offers. Beyond that the result is marked truncated. */
export const ACTIVE_JOBS_MAX_PAGES = 10

export function toActiveJob(offer: MyOffer): ActiveJob | null {
  const { post } = offer
  if (offer.status !== 'accepted' || !isActiveJobStatus(post.status)) return null
  return {
    offerId: offer.id,
    offeredPrice: offer.offeredPrice,
    post: { ...post, status: post.status },
    clientContact: offer.clientContact,
  }
}

/**
 * Derives active jobs from GET /v1/offers/mine. There is no confirmed status
 * filter or jobs endpoint, and an old accepted offer (e.g. a far-future
 * scheduled job) can sit on any page, so every page is read. Each page goes
 * through fetchMyOffers, which validates it and strips private fields.
 */
export async function fetchActiveJobs(
  source: MyOffersSource,
  signal: AbortSignal,
  { pageSize = MAX_MY_OFFERS_PAGE_SIZE, maxPages = ACTIVE_JOBS_MAX_PAGES } = {},
): Promise<ActiveJobsResult> {
  // Keyed by post: a post has at most one accepted offer. This also drops a
  // repeat when a new offer shifts items between page requests.
  const jobs = new Map<string, ActiveJob>()
  let scannedOffers = 0

  for (let page = 1; ; page++) {
    const result = await fetchMyOffers(source, { page, pageSize }, signal)
    scannedOffers += result.items.length
    for (const offer of result.items) {
      const job = toActiveJob(offer)
      if (job && !jobs.has(job.post.id)) jobs.set(job.post.id, job)
    }

    const finished = result.items.length === 0 || page * pageSize >= result.total
    if (finished || page >= maxPages) {
      return { jobs: [...jobs.values()], scannedOffers, totalOffers: result.total, truncated: !finished }
    }
  }
}

export function findActiveJob(result: ActiveJobsResult, postId: string): ActiveJob | null {
  return result.jobs.find(job => job.post.id === postId) ?? null
}
