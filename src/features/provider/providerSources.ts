import { appConfig } from '../../app/config'
import { authenticatedRequest, getSession } from '../auth/session'
import { providerRequestGuard } from './providerSession'
import { createEarningsSource } from './earnings/earnings.api'
import type { EarningsSource } from './earnings/earnings.types'
import { createJobActionSource } from './jobs/job-actions.api'
import type { JobActionSource } from './jobs/jobs.types'
import { createMyOffersSource } from './offers/my-offers.api'
import type { MyOffersSource } from './offers/offers.types'

const useMocks = import.meta.env.DEV && appConfig.useMockApi
const loadMocks = () => import('../../mocks/provider/runtime')

function guardedProvider() {
  const session = getSession()
  const accountId = session.status === 'authenticated' ? session.user.id : ''
  return { accountId, check: providerRequestGuard(accountId) }
}

async function mockDatabase(accountId: string, check: () => void) {
  const { getProviderDatabase } = await loadMocks()
  check()
  return getProviderDatabase(accountId)
}

const liveMyOffers = createMyOffersSource((path, signal) => authenticatedRequest<unknown>(path, { signal }))
const liveEarnings = createEarningsSource((path, signal) => authenticatedRequest<unknown>(path, { signal }))
const liveJobAction = createJobActionSource(path => authenticatedRequest(path, { method: 'POST', response: 'empty' }))

/** GET /v1/offers/mine — the backend filters by the JWT subject, never by a client-supplied ID. */
export const myOffersSource: MyOffersSource = async (params, signal) => {
  const { accountId, check } = guardedProvider()
  const raw = useMocks
    ? await (await mockDatabase(accountId, check)).fetchOffers(params, signal)
    : await liveMyOffers(params, signal)
  check()
  return raw
}

/** POST /v1/posts/:id/depart — authenticatedRequest never replays a failed write. */
export const jobActionSource: JobActionSource = async (postId, action) => {
  const { accountId, check } = guardedProvider()
  if (useMocks) await (await mockDatabase(accountId, check)).performJobAction(postId, action)
  else await liveJobAction(postId, action)
  check()
}

/** GET /v1/payments/earnings — own payouts only; the backend filters by the JWT subject. */
export const earningsSource: EarningsSource = async (params, signal) => {
  const { accountId, check } = guardedProvider()
  const raw = useMocks
    ? await (await mockDatabase(accountId, check)).fetchEarnings(params, signal)
    : await liveEarnings(params, signal)
  check()
  return raw
}
