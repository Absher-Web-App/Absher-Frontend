import type { PostOffer } from '../features/client/offers/offers.types'

export const mockOfferPostIds = {
  withOffers: 'post-with-offers', empty: 'post-without-offers', error: 'post-offers-error',
  expired: 'post-offers-expired', assignedExpired: 'job-assigned-expired-asap',
  onTheWay: 'job-on-the-way', cancellationConflict: 'job-cancellation-conflict',
  inProgress: 'job-in-progress', completed: 'job-completed', cancelled: 'job-cancelled',
} as const

export const sampleOffers: readonly { id: string; providerId: string; price: number; status: PostOffer['status'] }[] = [
  { id: 'offer-1', providerId: 'provider-1', price: 150, status: 'pending' },
  { id: 'offer-2', providerId: 'provider-2', price: 120, status: 'pending' },
  { id: 'offer-3', providerId: 'provider-3', price: 175, status: 'pending' },
  { id: 'offer-4', providerId: 'provider-4', price: 100, status: 'pending' },
  { id: 'offer-5', providerId: 'provider-5', price: 160, status: 'rejected' },
]

// These private fields never enter public provider profiles.
export const mockProviderPhones: Readonly<Record<string, string>> = {
  'provider-1': '+1 202-555-0101', 'provider-2': '+1 202-555-0102', 'provider-3': '+1 202-555-0103',
}
