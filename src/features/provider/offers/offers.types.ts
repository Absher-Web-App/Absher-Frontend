import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { priceSchema } from '../feed/feedFilters.schema.ts'
import { parsePublicPost, type PublicPost } from '../feed/feed.types.ts'

export const offerStatusSchema = z.enum(['pending', 'accepted', 'rejected', 'cancelled'])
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

export function parseProviderOffer(value: unknown, postId: string): ProviderOffer {
  const parsed = summarySchema.safeParse(value)
  if (!parsed.success || parsed.data.postId !== postId) throw new ApiError('Invalid offer response.', { kind: 'invalid-response' })
  return { ...parsed.data, post: parsePublicPost((value as { post?: unknown }).post, postId) }
}
