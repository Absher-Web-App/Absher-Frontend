import { z } from 'zod'
import { appConfig } from '../../app/config'
import { authenticatedRequest, getSession } from '../auth/session'
import { ApiError } from '../../shared/api/apiError'
import { gatewayProviderProfileSchema, publicProviderProfileSchema as publicProvider } from '../../shared/model/publicProviderProfile'
import { parseOwnedPost, unavailablePost } from './posts/posts.types'
import { sanitizeJobDetails } from './jobs/jobs.contact'
import type { JobDetailsSource, CancelAndReopenSource } from './jobs/jobs.types'
import type { OfferActionSource, OfferSort, PostOffersSource } from './offers/offers.types'
import { createPaymentHistorySource } from './payments/payments.api'
import type { PaymentHistorySource } from './payments/payments.types'
import type { ProviderProfileSource } from './providers/providers.types'
import type { CompleteAndRateSource } from './reviews/reviews.types'

const offerProvider = publicProvider.pick({ id: true, avgRating: true, completedJobsCount: true }).extend({
  fullName: publicProvider.shape.displayName,
  avatarUrl: publicProvider.shape.photoUrl.optional(),
}).transform(({ fullName, avatarUrl, ...provider }) => ({ ...provider, displayName: fullName, photoUrl: avatarUrl ?? null }))
const offersPage = z.object({
  page: z.number().int().positive(), limit: z.number().int().min(1).max(50), total: z.number().int().nonnegative(),
  data: z.array(z.object({ id: z.string().min(1), offeredPrice: z.number().positive(),
    status: z.enum(['pending', 'accepted', 'rejected', 'cancelled']), provider: offerProvider })),
})
const offerSort: Record<OfferSort, string> = {
  offered_price: 'offeredPriceAsc', avg_rating: 'ratingDesc', completed_jobs_count: 'completedJobsDesc',
}
const timestamp = z.iso.datetime({ offset: true }).nullish()
const lifecycleFields = z.object({
  assignedAt: timestamp, departedAt: timestamp, startedAt: timestamp, completedAt: timestamp,
  assignedProviderId: z.string().min(1).nullish(),
  acceptedAmount: z.number().positive().nullish(),
  providerContact: z.object({ providerId: z.string().min(1), phone: z.string().nullish() }).nullish(),
})
const gatewayLifecycleFields = lifecycleFields.omit({ acceptedAmount: true, providerContact: true })
  .extend({ counterpartyPhone: z.string().nullish() })
  .transform(({ counterpartyPhone, assignedProviderId, ...lifecycle }) => ({
    ...lifecycle,
    assignedProviderId,
    providerContact: assignedProviderId && counterpartyPhone ? { providerId: assignedProviderId, phone: counterpartyPhone } : null,
  }))
const useMocks = import.meta.env.DEV && appConfig.useMockApi

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new ApiError('The gateway returned an invalid response.', { kind: 'invalid-response' })
  return result.data
}
function clientId() {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'client') throw unavailablePost()
  return session.user.id
}
async function mockDatabase() {
  const owner = clientId()
  const { getMockDatabase } = await import('../../mocks/runtime')
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return getMockDatabase()
}

export const jobSource: JobDetailsSource = async (postId, signal) => {
  const owner = clientId()
  const raw = useMocks
    ? await (await mockDatabase()).fetchPost(postId, signal)
    : await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(postId)}`, { signal })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  const post = parseOwnedPost(raw, owner, postId)
  const lifecycle = useMocks ? parse(lifecycleFields, raw) : parse(gatewayLifecycleFields, raw)
  return sanitizeJobDetails({ ...post, ...lifecycle })
}
export const offersSource: PostOffersSource = async (params, signal) => {
  const owner = clientId()
  if (useMocks) return (await mockDatabase()).fetchOffers(params, signal)
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.pageSize) })
  if (params.sort) query.set('sort', offerSort[params.sort])
  const raw = await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(params.postId)}/offers?${query}`, { signal })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  const { data, limit, page, total } = parse(offersPage, raw)
  if (page !== params.page || limit !== params.pageSize || data.length > limit) {
    throw new ApiError('The gateway returned an invalid offer list.', { kind: 'invalid-response' })
  }
  return { items: data, page, pageSize: limit, total }
}
export const offerActionSource: OfferActionSource = async (postId, decision) => {
  clientId()
  if (useMocks) return (await mockDatabase()).submit(postId, decision)
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/offers/${encodeURIComponent(decision.offerId)}/${decision.action}`, {
    method: 'POST', response: 'empty',
  })
}
export const paymentSource: PaymentHistorySource = async signal => {
  const owner = clientId()
  if (useMocks) return (await mockDatabase()).fetchPayments(signal)
  return createPaymentHistorySource(async (path, signal) => {
    if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
    const response = await authenticatedRequest<unknown>(path, { signal })
    if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
    return response
  })(signal)
}
export const providerSource: ProviderProfileSource = async (id, signal) => {
  const owner = clientId()
  if (useMocks) return (await mockDatabase()).fetchProvider(id, signal)
  try {
    const raw = await authenticatedRequest<unknown>(`/providers/${encodeURIComponent(id)}`, { signal })
    if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
    const profile = parse(gatewayProviderProfileSchema, raw)
    if (profile.id !== id) throw new ApiError('The gateway returned a different provider.', { kind: 'invalid-response' })
    return profile
  } catch (error) {
    if (error instanceof ApiError && error.details.kind === 'http' && error.details.status === 404) return null
    throw error
  }
}
export const cancelAndReopenSource: CancelAndReopenSource = async (postId, input) => {
  const owner = clientId()
  if (useMocks) return (await mockDatabase()).cancelAndReopen(postId, input)
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/cancel-and-reopen`, { method: 'POST', json: input, response: 'empty' })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return jobSource(postId, new AbortController().signal)
}
export const completeAndRateSource: CompleteAndRateSource = async (postId, input) => {
  const owner = clientId()
  if (useMocks) return (await mockDatabase()).completeAndRate(postId, input)
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/complete`, { method: 'POST', json: input, response: 'empty' })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return jobSource(postId, new AbortController().signal)
}
