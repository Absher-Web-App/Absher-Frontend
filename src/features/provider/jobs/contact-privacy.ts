import type { QueryCacheNotifyEvent, QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { canSeeClientContact } from '../offers/my-offers.api.ts'
import type { MyOffer, MyOffersPage } from '../offers/offers.types.ts'
import type { ActiveJob, ActiveJobsResult } from './jobs.types.ts'

type HasContact = { clientContact: unknown }

function withoutContact<T extends HasContact>(items: readonly T[], id: (item: T) => string, hide: (offerId: string) => boolean) {
  let changed = false
  const next = items.map(item => {
    if (item.clientContact === null || !hide(id(item))) return item
    changed = true
    return { ...item, clientContact: null }
  })
  return changed ? next : null
}

/**
 * Removes the client contact of the matching offers from every cached
 * provider query (all My Offers pages and the active jobs list), including
 * inactive ones that would otherwise keep it until garbage collection.
 */
export function hideClientContacts(client: QueryClient, providerId: string, hide: (offerId: string) => boolean) {
  client.setQueriesData<MyOffersPage>({ queryKey: queryKeys.providerOffers(providerId) }, page => {
    if (!page || !Array.isArray(page.items)) return page
    const items = withoutContact<MyOffer>(page.items, offer => offer.id, hide)
    return items ? { ...page, items } : page
  })
  client.setQueriesData<ActiveJobsResult>({ queryKey: queryKeys.providerActiveJobs(providerId) }, result => {
    if (!result || !Array.isArray(result.jobs)) return result
    const jobs = withoutContact<ActiveJob>(result.jobs, job => job.offerId, hide)
    return jobs ? { ...result, jobs } : result
  })
}

/**
 * Which offers fresh data proves must not show contact any more.
 * Offer IDs, not post IDs: after cancel-and-reopen the same post can have a
 * new accepted offer while the old one is cancelled.
 */
export function contactRevocations(queryKey: readonly unknown[], data: unknown): ((offerId: string) => boolean) | null {
  const kind = queryKey[3]
  if (kind === 'offers' && data && Array.isArray((data as MyOffersPage).items)) {
    const revoked = new Set((data as MyOffersPage).items
      .filter(offer => !canSeeClientContact(offer.status, offer.post.status))
      .map(offer => offer.id))
    return revoked.size ? offerId => revoked.has(offerId) : null
  }
  // A complete active jobs list is the full set of offers allowed to show contact.
  if (kind === 'jobs' && data && Array.isArray((data as ActiveJobsResult).jobs) && !(data as ActiveJobsResult).truncated) {
    const allowed = new Set((data as ActiveJobsResult).jobs.map(job => job.offerId))
    return offerId => !allowed.has(offerId)
  }
  return null
}

/**
 * Whenever fresh provider data arrives (refetch after an action, a 409, window
 * focus...), clear stale contact everywhere else in the cache. Logout and
 * account switches already remove the whole provider cache (AppProviders).
 * Returns the unsubscribe function.
 */
export function installContactPrivacy(client: QueryClient) {
  return client.getQueryCache().subscribe((event: QueryCacheNotifyEvent) => {
    if (event.type === 'updated' && event.action.type === 'error') {
      const key = event.query.queryKey
      if (key[0] !== 'provider' || key[1] !== 'account' || typeof key[2] !== 'string' || !['offers', 'jobs'].includes(String(key[3]))) return
      for (const query of client.getQueryCache().findAll({ queryKey: queryKeys.providerAccount(key[2]) })) {
        const data = query.state.data as MyOffersPage | ActiveJobsResult | undefined
        if (!data) continue
        if (query.queryKey[3] === 'offers' && 'items' in data) {
          query.setState({ data: { ...data, items: data.items.map(item => ({ ...item, clientContact: null })) } })
        } else if (query.queryKey[3] === 'jobs' && 'jobs' in data) {
          query.setState({ data: { ...data, jobs: data.jobs.map(job => ({ ...job, clientContact: null })) } })
        }
      }
      return
    }
    // `manual` successes are our own setQueriesData writes: skip them to avoid loops.
    if (event.type !== 'updated' || event.action.type !== 'success' || event.action.manual) return
    const key = event.query.queryKey
    const root = queryKeys.providerRoot
    if (key[0] !== root[0] || key[1] !== 'account' || typeof key[2] !== 'string') return
    const hide = contactRevocations(key, event.query.state.data)
    if (hide) hideClientContacts(client, key[2], hide)
  })
}
