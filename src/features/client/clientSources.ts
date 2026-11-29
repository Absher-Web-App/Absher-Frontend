import { z } from 'zod'
import { appConfig } from '../../app/config'
import { authenticatedRequest, getSession } from '../auth/session'
import { ApiError } from '../../shared/api/apiError'
import { parseOwnedPost, unavailablePost } from './posts/posts.types'
import { sanitizeJobDetails } from './jobs/jobs.contact'
import type { JobDetailsSource, CancelAndReopenSource } from './jobs/jobs.types'
import type { OfferActionSource, PostOffersSource } from './offers/offers.types'
import type { PaymentHistorySource } from './payments/payments.types'
import type { ProviderProfileSource } from './providers/providers.types'
import type { CompleteAndRateSource } from './reviews/reviews.types'

const publicProvider = z.object({
  id: z.string().min(1), displayName: z.string(), city: z.string(), bio: z.string().nullable(),
  photoUrl: z.string().nullable().refine(value => value === null || /^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value)),
  avgRating: z.number().min(0).max(5).nullable(), completedJobsCount: z.number().int().nonnegative(),
})
const offerProvider = publicProvider.pick({ id: true, displayName: true, avgRating: true, completedJobsCount: true })
const offersPage = z.object({
  page: z.number().int().positive(), pageSize: z.number().int().positive(), total: z.number().int().nonnegative(),
  items: z.array(z.object({ id: z.string().min(1), offeredPrice: z.number().positive(),
    status: z.enum(['pending', 'accepted', 'rejected', 'cancelled']), provider: offerProvider })),
})
const timestamp = z.iso.datetime({ offset: true }).nullish()
const lifecycleFields = z.object({
  assignedAt: timestamp, departedAt: timestamp, startedAt: timestamp, completedAt: timestamp,
  assignedProviderId: z.string().min(1).nullish(),
  providerContact: z.object({ providerId: z.string().min(1), phone: z.string().nullish() }).nullish(),
})
const paymentsSchema = z.array(z.object({
  postId: z.string().min(1), offerId: z.string().min(1), amount: z.number().nonnegative(),
  status: z.enum(['held', 'released', 'refunded_full', 'split_50_50']),
  heldAt: timestamp, settledAt: timestamp, settlementPending: z.boolean().optional(),
}))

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
  const raw = import.meta.env.DEV && appConfig.useMockApi
    ? await (await mockDatabase()).fetchPost(postId, signal)
    : await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(postId)}`, { signal })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  const post = parseOwnedPost(raw, owner, postId)
  return sanitizeJobDetails({ ...post, ...parse(lifecycleFields, raw) })
}
export const offersSource: PostOffersSource = async (params, signal) => {
  clientId()
  if (import.meta.env.DEV && appConfig.useMockApi) return (await mockDatabase()).fetchOffers(params, signal)
  const query = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) })
  if (params.sort) query.set('sort', params.sort)
  return parse(offersPage, await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(params.postId)}/offers?${query}`, { signal }))
}
export const offerActionSource: OfferActionSource = async (postId, decision) => {
  clientId()
  if (import.meta.env.DEV && appConfig.useMockApi) return (await mockDatabase()).submit(postId, decision)
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/offers/${encodeURIComponent(decision.offerId)}/${decision.action}`, {
    method: 'POST', response: 'empty',
  })
}
export const paymentSource: PaymentHistorySource = async signal => {
  clientId()
  if (import.meta.env.DEV && appConfig.useMockApi) return (await mockDatabase()).fetchPayments(signal)
  return parse(paymentsSchema, await authenticatedRequest<unknown>('/payments/mine', { signal }))
}
export const providerSource: ProviderProfileSource = async (id, signal) => {
  clientId()
  if (import.meta.env.DEV && appConfig.useMockApi) return (await mockDatabase()).fetchProvider(id, signal)
  try {
    const profile = parse(publicProvider, await authenticatedRequest<unknown>(`/providers/${encodeURIComponent(id)}`, { signal }))
    if (profile.id !== id) throw new ApiError('The gateway returned a different provider.', { kind: 'invalid-response' })
    return profile
  } catch (error) {
    if (error instanceof ApiError && error.details.kind === 'http' && error.details.status === 404) return null
    throw error
  }
}
export const cancelAndReopenSource: CancelAndReopenSource = async (postId, input) => {
  const owner = clientId()
  if (import.meta.env.DEV && appConfig.useMockApi) return (await mockDatabase()).cancelAndReopen(postId, input)
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/cancel-and-reopen`, { method: 'POST', json: input, response: 'empty' })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return jobSource(postId, new AbortController().signal)
}
export const completeAndRateSource: CompleteAndRateSource = async (postId, input) => {
  const owner = clientId()
  if (import.meta.env.DEV && appConfig.useMockApi) return (await mockDatabase()).completeAndRate(postId, input)
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/complete`, { method: 'POST', json: input, response: 'empty' })
  if (clientId() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return jobSource(postId, new AbortController().signal)
}
