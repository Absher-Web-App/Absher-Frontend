import { z } from 'zod'
import { appConfig } from '../../../app/config'
import { authenticatedRequest } from '../../auth/session'
import { ApiError } from '../../../shared/api/apiError'
import { providerRequestGuard } from '../providerSession'
import { myOffersSource } from '../providerSources'
import type { PublicPost } from '../feed/feed.types'
import { validPostId } from '../feed/postDetails.api'
import { createOfferSchema, type SubmitOfferInput } from './offer.schema'
import { offerBlockReason } from './offer.rules'
import { parseOfferEligibility, parseProviderOffer, parseProviderOfferSummary, type OfferEligibility } from './offers.types'
import { fetchMyOffers, MAX_MY_OFFERS_PAGE_SIZE } from './my-offers.api'

const useMocks = import.meta.env.DEV && appConfig.useMockApi
const pending = new Set<string>()
const providerAccountSchema = z.object({ id: z.string(), role: z.literal('provider'), isSuspended: z.boolean() })

async function findExistingOffer(postId: string, signal: AbortSignal, checkSession: () => void) {
  const pageSize = MAX_MY_OFFERS_PAGE_SIZE
  for (let page = 1; ; page++) {
    checkSession()
    signal.throwIfAborted()
    const offers = await fetchMyOffers(myOffersSource, { page, pageSize }, signal)
    const match = offers.items.find(offer => offer.post.id === postId &&
      (offer.status === 'accepted' || offer.status === 'pending' || offer.status === 'cancelled'))
    if (match) return { id: match.id, offeredPrice: match.offeredPrice, status: match.status, postId }
    if (!offers.items.length || page * offers.pageSize >= offers.total) return null
  }
}

export async function getOfferEligibility(accountId: string, postId: string, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  if (!validPostId(postId)) throw new Error('A valid post ID is required.')
  let response: unknown
  if (useMocks) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    response = await getProviderDatabase(accountId).getOfferEligibility(postId, signal)
  } else {
    const raw = await authenticatedRequest<unknown>('/users/me', { signal })
    checkSession()
    const account = providerAccountSchema.safeParse(raw)
    if (!account.success || account.data.id !== accountId) {
      throw new ApiError('The gateway returned an invalid provider account.', { kind: 'invalid-response' })
    }
    const suspended = account.data.isSuspended
    response = { suspended, existingOffer: suspended ? null : await findExistingOffer(postId, signal, checkSession) }
  }
  signal.throwIfAborted()
  checkSession()
  return parseOfferEligibility(response, postId)
}

export async function submitProviderOffer(accountId: string, post: PublicPost, eligibility: OfferEligibility, input: SubmitOfferInput) {
  const checkSession = providerRequestGuard(accountId)
  if (!validPostId(post.id)) throw new Error('A valid post ID is required.')
  const reason = offerBlockReason(post, eligibility)
  if (reason) throw new Error(reason)
  const payload = createOfferSchema(post.maxPrice).parse(input)
  const key = JSON.stringify([accountId, post.id])
  if (pending.has(key)) throw new Error('An offer submission is already pending.')
  pending.add(key)
  try {
    if (useMocks) {
      const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
      checkSession()
      const raw = await getProviderDatabase(accountId).submitOffer(post.id, payload)
      checkSession()
      return parseProviderOffer(raw, post.id)
    }
    checkSession()
    const raw = await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(post.id)}/offers`, {
      method: 'POST', json: { offeredPrice: Number(payload.offeredPrice) },
    })
    checkSession()
    return parseProviderOfferSummary(raw, post.id)
  } finally { pending.delete(key) }
}
