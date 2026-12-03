import { createProviderDatabase } from './database'
import type { MockDatabase } from '../database'
import type { MyOffersPage, MyOffersParams } from '../../features/provider/offers/offers.types'
import type { EarningsPage, EarningsParams } from '../../features/provider/earnings/earnings.types'
import { isOpenPost } from '../../features/provider/feed/feed.types'
import { feedFiltersSchema, priceMinorUnits, type FeedFilters } from '../../features/provider/feed/feedFilters.schema'
import type { ProfileUpdate } from '../../features/provider/profile/profile.schema'
import type { OwnProviderProfile } from '../../features/provider/profile/profile.types'
import type { SubmitOfferInput } from '../../features/provider/offers/offer.schema'
import type { JobAction } from '../../features/provider/jobs/jobs.rules'
import { mockDelay } from '../mockDelay'

/** Existing edge-case fixtures plus the requests authored in the client preview. */
export function createLinkedProviderDatabase(profileId: string, marketplace: MockDatabase) {
  const fixtures = createProviderDatabase(profileId)
  marketplace.registerProvider({ id: profileId, displayName: 'Demo provider', city: 'Riyadh',
    photoUrl: null, bio: 'Available for local service requests.', avgRating: null, completedJobsCount: 0 })
  const normal = () => fixtures.getScenario() === 'normal' && fixtures.getHistoryScenario() === 'normal'
  function ownProfile(profile: OwnProviderProfile): OwnProviderProfile {
    return normal() ? { ...marketplace.providerProfile(profileId)!, verification: profile.verification } : profile
  }
  const pageOf = <T,>(items: T[], params: MyOffersParams) => ({ ...params, total: items.length,
    items: items.slice((params.page - 1) * params.pageSize, params.page * params.pageSize) })
  return {
    ...fixtures,
    async getPosts(input: FeedFilters, signal: AbortSignal) {
      if (!normal()) return fixtures.getPosts(input, signal)
      const filters = feedFiltersSchema.parse(input)
      const seeded = await fixtures.getPosts({ ...filters, page: 1, pageSize: 100 }, signal)
      const shared = marketplace.publicPosts().filter(post => isOpenPost(post) &&
        (!filters.categoryId || post.category.id === filters.categoryId) &&
        (!filters.city || post.city.toLowerCase() === filters.city.toLowerCase()) &&
        (!filters.area || post.area.toLowerCase() === filters.area.toLowerCase()) &&
        (!filters.timingType || post.timingType === filters.timingType) &&
        (!filters.maxPrice || priceMinorUnits(post.maxPrice) <= priceMinorUnits(filters.maxPrice))).reverse()
      return pageOf([...shared, ...seeded.items], filters)
    },
    async getPost(postId: string, signal: AbortSignal) {
      if (!marketplace.hasPost(postId)) return fixtures.getPost(postId, signal)
      await mockDelay(signal)
      return marketplace.publicPost(postId)
    },
    async getOfferEligibility(postId: string, signal: AbortSignal) {
      if (!marketplace.hasPost(postId)) return fixtures.getOfferEligibility(postId, signal)
      await mockDelay(signal)
      const offer = marketplace.providerOffers(profileId).find(item => item.post.id === postId)
      return { suspended: false, existingOffer: offer ? { id: offer.id, postId, offeredPrice: offer.offeredPrice, status: offer.status } : null }
    },
    async submitOffer(postId: string, input: SubmitOfferInput) {
      return marketplace.hasPost(postId) ? marketplace.submitProviderOffer(postId, profileId, input.offeredPrice) : fixtures.submitOffer(postId, input)
    },
    async fetchOffers(params: MyOffersParams, signal: AbortSignal) {
      if (!normal()) return fixtures.fetchOffers(params, signal)
      const seeded = await fixtures.fetchOffers({ page: 1, pageSize: 1000 }, signal) as MyOffersPage
      return pageOf([...marketplace.providerOffers(profileId), ...seeded.items], params)
    },
    async fetchEarnings(params: EarningsParams, signal: AbortSignal) {
      if (!normal()) return fixtures.fetchEarnings(params, signal)
      const seeded = await fixtures.fetchEarnings({ page: 1, pageSize: 1000 }, signal) as EarningsPage
      const items = [...marketplace.providerEarnings(profileId), ...seeded.items]
      return { ...pageOf(items, params), currency: seeded.currency, totals: {
        paidOut: items.reduce((sum, item) => sum + item.providerPayoutAmount, 0),
        held: items.reduce((sum, item) => sum + (item.status === 'held' ? item.totalAmount : 0), 0),
      } }
    },
    async performJobAction(postId: string, action: JobAction) {
      return marketplace.hasPost(postId) ? marketplace.performProviderAction(postId, profileId, action) : fixtures.performJobAction(postId, action)
    },
    async getProfile(signal: AbortSignal) {
      return ownProfile(await fixtures.getProfile(signal))
    },
    async submitVerification(signal?: AbortSignal) {
      return ownProfile(await fixtures.submitVerification(signal))
    },
    async updateProfile(input: ProfileUpdate) {
      await fixtures.updateProfile(input)
      if (normal()) marketplace.updateProviderBio(profileId, input.bio)
    },
    settleQueuedReleases() {
      let count = fixtures.settleQueuedReleases()
      for (const payment of marketplace.providerEarnings(profileId)) {
        if (payment.status === 'held' && !['assigned', 'on_the_way', 'in_progress'].includes(payment.postStatus ?? '')) {
          marketplace.confirmSettlement(payment.postId)
          count++
        }
      }
      return count
    },
  }
}
