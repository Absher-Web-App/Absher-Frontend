// Shared provider offer contract (PFE1 owns this file; PFE2 added the
// "My Offers" section). Coordinate changes with both provider developers.

/** OFFERS.status CHECK values from the InitMeshwari schema. */
export const providerOfferStatuses = ['pending', 'accepted', 'rejected', 'cancelled', 'withdrawn'] as const
export type ProviderOfferStatus = (typeof providerOfferStatuses)[number]

/** JOB_POSTS.status CHECK values from the InitMeshwari schema. */
export const offerPostStatuses = [
  'open', 'assigned', 'on_the_way', 'in_progress', 'completed', 'cancelled', 'expired',
] as const
export type OfferPostStatus = (typeof offerPostStatuses)[number]

/** Post statuses in which the chosen provider may see the client's contact and pin. */
export const activeJobStatuses = ['assigned', 'on_the_way', 'in_progress'] as const satisfies readonly OfferPostStatus[]
export type ActiveJobStatus = (typeof activeJobStatuses)[number]

// ---------------------------------------------------------------------------
// My Offers (PFE2) — GET /v1/offers/mine
// ---------------------------------------------------------------------------

/** Public post fields a provider may see for any of their offers. */
export interface OfferPostSummary {
  id: string
  status: OfferPostStatus
  category: { id: string; nameEn: string }
  description: string
  city: string
  area: string
  maxPrice: number
  timingType: 'asap' | 'scheduled'
  expiresAt: string | null
  scheduledAt: string | null
}

/** Private client details. Present only for an accepted offer on an active job. */
export interface ClientContact {
  phone: string
  exactAddress: string | null
  latitude: number | null
  longitude: number | null
}

export interface MyOffer {
  id: string
  offeredPrice: number
  status: ProviderOfferStatus
  createdAt: string
  post: OfferPostSummary
  clientContact: ClientContact | null
}

export interface MyOffersParams {
  page: number
  pageSize: number
}

export interface MyOffersPage {
  items: MyOffer[]
  page: number
  pageSize: number
  total: number
}

/**
 * Returns the raw gateway (or mock) response. fetchMyOffers validates it and
 * strips anything outside the MyOffer contract before it reaches the cache.
 */
export type MyOffersSource = (params: MyOffersParams, signal: AbortSignal) => Promise<unknown>
