import type { ActiveJobStatus, ClientContact, OfferPostSummary } from '../offers/offers.types.ts'
import type { JobAction } from './jobs.rules.ts'

/** Sends one job action (e.g. POST /v1/posts/:id/depart). Resolves when the backend accepts it. */
export type JobActionSource = (postId: string, action: JobAction) => Promise<void>

/** An accepted offer whose post is assigned, on_the_way or in_progress. */
export interface ActiveJob {
  offerId: string
  offeredPrice: number
  post: OfferPostSummary & { status: ActiveJobStatus }
  /** Server-returned client contact; null if the backend did not send it. */
  clientContact: ClientContact | null
}

export interface ActiveJobsResult {
  /** Backend order (newest offer first). */
  jobs: ActiveJob[]
  /** Offers examined across all pages. */
  scannedOffers: number
  /** The backend's `total` for GET /v1/offers/mine. */
  totalOffers: number
  /** The page limit was reached before every offer was examined. */
  truncated: boolean
}
