export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'

export const offerSortKeys = ['offered_price', 'avg_rating', 'completed_jobs_count'] as const
export type OfferSort = (typeof offerSortKeys)[number]

export interface PostOffer {
  id: string
  offeredPrice: number
  status: OfferStatus
  provider: {
    id: string
    displayName: string
    photoUrl?: string | null
    avgRating: number | null
    completedJobsCount: number
  }
}

export interface PostOffersParams {
  postId: string
  page: number
  pageSize: number
  sort?: OfferSort
}

export interface PostOffersPage {
  items: PostOffer[]
  page: number
  pageSize: number
  total: number
}

// Sources translate their own response shape into this frontend contract.
export type PostOffersSource = (
  params: PostOffersParams,
  signal: AbortSignal,
) => Promise<PostOffersPage>

export interface OfferDecision {
  offerId: string
  action: 'accept' | 'decline'
}

export type OfferActionSource = (postId: string, decision: OfferDecision) => Promise<void>
