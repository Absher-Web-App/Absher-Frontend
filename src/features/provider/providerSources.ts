import { appConfig } from '../../app/config'
import { authenticatedRequest, getSession } from '../auth/session'
import { ApiError } from '../../shared/api/apiError'
import { createEarningsSource } from './earnings/earnings.api'
import type { EarningsSource } from './earnings/earnings.types'
import { createJobActionSource } from './jobs/job-actions.api'
import type { JobActionSource } from './jobs/jobs.types'
import { createMyOffersSource } from './offers/my-offers.api'
import type { MyOffersSource } from './offers/offers.types'

const useMocks = import.meta.env.DEV && appConfig.useMockApi
const loadMocks = () => import('../../mocks/provider/myOffers.mock')

function requireProvider() {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'provider') {
    throw new ApiError('A provider session is required.', { kind: 'http', status: 403, body: undefined, retryAfter: null })
  }
  return session.user.id
}

const liveMyOffers = createMyOffersSource((path, signal) => authenticatedRequest<unknown>(path, { signal }))
const liveEarnings = createEarningsSource((path, signal) => authenticatedRequest<unknown>(path, { signal }))
const liveJobAction = createJobActionSource(path => authenticatedRequest(path, { method: 'POST', response: 'empty' }))

/** GET /v1/offers/mine — the backend filters by the JWT subject, never by a client-supplied ID. */
export const myOffersSource: MyOffersSource = async (params, signal) => {
  const owner = requireProvider()
  const raw = useMocks
    ? await (await loadMocks()).demoMyOffersSource(params, signal)
    : await liveMyOffers(params, signal)
  if (requireProvider() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return raw
}

/** POST /v1/posts/:id/depart — authenticatedRequest never replays a failed write. */
export const jobActionSource: JobActionSource = async (postId, action) => {
  requireProvider()
  if (useMocks) return (await loadMocks()).demoJobActionSource(postId, action)
  return liveJobAction(postId, action)
}

/** GET /v1/payments/earnings — own payouts only; the backend filters by the JWT subject. */
export const earningsSource: EarningsSource = async (params, signal) => {
  const owner = requireProvider()
  const raw = useMocks
    ? await (await loadMocks()).demoEarningsSource(params, signal)
    : await liveEarnings(params, signal)
  if (requireProvider() !== owner) throw new DOMException('The session changed.', 'AbortError')
  return raw
}
