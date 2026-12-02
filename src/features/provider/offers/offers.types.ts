import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { priceSchema } from '../feed/feedFilters.schema.ts'
import { parsePublicPost, type PublicPost, type OfferPostStatus } from '../feed/feed.types.ts'

export const providerOfferStatuses = ['pending', 'accepted', 'rejected', 'cancelled', 'withdrawn'] as const
export const offerStatusSchema = z.enum(providerOfferStatuses)
export type ProviderOfferStatus = z.infer<typeof offerStatusSchema>
export { offerPostStatuses, type OfferPostStatus } from '../feed/feed.types.ts'

export const activeJobStatuses = ['assigned', 'on_the_way', 'in_progress'] as const satisfies readonly OfferPostStatus[]
export type ActiveJobStatus = (typeof activeJobStatuses)[number]
const summarySchema = z.object({ id: z.string().min(1), postId: z.string().min(1), offeredPrice: priceSchema, status: offerStatusSchema })
export type ProviderOfferSummary = z.infer<typeof summarySchema>
export type ProviderOffer = ProviderOfferSummary & { post: PublicPost }
const eligibilitySchema = z.object({ suspended: z.boolean(), existingOffer: summarySchema.nullable() })
export type OfferEligibility = z.infer<typeof eligibilitySchema>

export function parseOfferEligibility(value: unknown, postId: string): OfferEligibility {
  const parsed = eligibilitySchema.safeParse(value)
  if (!parsed.success || (parsed.data.existingOffer && parsed.data.existingOffer.postId !== postId)) {
    throw new ApiError('Invalid offer eligibility response.', { kind: 'invalid-response' })
  }
  return parsed.data
}

export function parseProviderOfferSummary(value: unknown, postId: string): ProviderOfferSummary {
  const parsed = summarySchema.safeParse(value)
  if (!parsed.success || parsed.data.postId !== postId) throw new ApiError('Invalid offer response.', { kind: 'invalid-response' })
  return parsed.data
}

export function parseProviderOffer(value: unknown, postId: string): ProviderOffer {
  return { ...parseProviderOfferSummary(value, postId), post: parsePublicPost((value as { post?: unknown }).post, postId) }
}

export type OfferPostSummary = Omit<PublicPost, 'offersCount'> & { offersCount?: number }

/** Private client details. Present only for an accepted offer on an active job. */
export interface ClientContact {
  phone: string | null
  exactAddress: string | null
  latitude: number | null
  longitude: number | null
}

export interface MyOffer {
  id: string
  offeredPrice: ProviderOfferSummary['offeredPrice']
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
