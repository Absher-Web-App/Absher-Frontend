import { appConfig } from '../../../app/config'
import { providerRequestGuard } from '../providerSession'
import type { PublicPost } from '../feed/feed.types'
import { validPostId } from '../feed/postDetails.api'
import { createOfferSchema, type SubmitOfferInput } from './offer.schema'
import { offerBlockReason } from './offer.rules'
import { parseOfferEligibility, parseProviderOffer, type OfferEligibility } from './offers.types'

export const canSubmitProviderOffer = import.meta.env.DEV && appConfig.useMockApi
const pending = new Set<string>()

export async function getOfferEligibility(accountId: string, postId: string, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  if (!validPostId(postId)) throw new Error('A valid post ID is required.')
  if (!canSubmitProviderOffer) throw new Error('Offer submission is currently unavailable.')
  const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
  checkSession()
  const response = await getProviderDatabase(accountId).getOfferEligibility(postId, signal)
  signal.throwIfAborted()
  checkSession()
  return parseOfferEligibility(response, postId)
}

export async function submitProviderOffer(accountId: string, post: PublicPost, eligibility: OfferEligibility, input: SubmitOfferInput) {
  const checkSession = providerRequestGuard(accountId)
  if (!validPostId(post.id)) throw new Error('A valid post ID is required.')
  if (!canSubmitProviderOffer) throw new Error('Offer submission is currently unavailable.')
  const reason = offerBlockReason(post, eligibility)
  if (reason) throw new Error(reason)
  const payload = createOfferSchema(post.maxPrice).parse(input)
  const key = JSON.stringify([accountId, post.id])
  if (pending.has(key)) throw new Error('An offer submission is already pending.')
  pending.add(key)
  try {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    const raw = await getProviderDatabase(accountId).submitOffer(post.id, payload)
    checkSession()
    return parseProviderOffer(raw, post.id)
  } finally { pending.delete(key) }
}
