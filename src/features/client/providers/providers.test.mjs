import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { createMockOfferScenario, mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import { mockProviderProfile } from '../../../mocks/providers.mock.ts'
import { postOffersOptions } from '../offers/offers.queries.ts'
import { providerProfileOptions } from './providers.queries.ts'

function createQueryClient(t) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  t.after(() => client.clear())
  return client
}

test('each offer links to a matching public provider profile', async (t) => {
  const client = createQueryClient(t)
  const { items } = await client.fetchQuery(postOffersOptions('client-1', {
    postId: mockOfferPostIds.withOffers, page: 1, pageSize: 5,
  }, createMockOfferScenario().fetchOffers))
  assert.equal(items.length, 5)

  const profiles = await Promise.all(items.map(({ provider }) =>
    client.fetchQuery(providerProfileOptions(provider.id, mockProviderProfile)),
  ))

  for (const [index, { provider }] of items.entries()) {
    const profile = profiles[index]
    assert.equal(profile.id, provider.id)
    assert.equal(profile.displayName, provider.displayName)
    assert.equal(profile.avgRating, provider.avgRating)
    assert.equal(profile.completedJobsCount, provider.completedJobsCount)
    assert.equal(client.getQueryData(['provider', provider.id]), profile)
  }

  assert.match(profiles[0].photoUrl, /omar-profile\.webp$/)
  assert.match(profiles[0].bio, /local deliveries/)
  assert.equal(profiles[3].photoUrl, null)
  assert.equal(profiles[3].bio, null)
  assert.equal(profiles[3].avgRating, null)
})

test('distinguishes a missing provider from a failed request', async (t) => {
  const client = createQueryClient(t)
  const missing = providerProfileOptions('provider-missing', mockProviderProfile)
  const failing = providerProfileOptions('provider-error', mockProviderProfile)

  const [profile] = await Promise.all([
    client.fetchQuery(missing),
    assert.rejects(client.fetchQuery(failing), /Could not load provider profile/),
  ])

  assert.equal(profile, null)
  assert.equal(client.getQueryState(missing.queryKey).status, 'success')
  assert.equal(client.getQueryState(failing.queryKey).status, 'error')
})

test('only public profile fields enter the provider query cache', async (t) => {
  const client = createQueryClient(t)
  const profile = {
    id: 'provider-1',
    displayName: 'Omar',
    city: 'Riyadh',
    bio: 'Public bio',
    photoUrl: null,
    avgRating: 4.8,
    completedJobsCount: 24,
  }
  const options = providerProfileOptions(profile.id, async () => ({
    ...profile,
    phone: 'mock-phone',
    email: 'mock-email',
    privateNote: 'mock-private-note',
    adminNotes: 'mock-admin-notes',
  }))

  assert.deepEqual(await client.fetchQuery(options), profile)
  assert.deepEqual(client.getQueryData(options.queryKey), profile)
})
