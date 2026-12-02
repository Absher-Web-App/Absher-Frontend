type QueryParams = Readonly<Record<string, string | number | boolean | null | undefined>>

// Prefixes allow invalidation by account, collection, or post.
const clientRoot = ['client'] as const
const client = (clientId: string) => [...clientRoot, clientId] as const
const clientPosts = (clientId: string) => [...client(clientId), 'posts'] as const
const postOffers = (clientId: string, postId: string) =>
  [...client(clientId), 'offers', postId] as const

// Private provider data lives under ['provider', 'account', id] so AppProviders
// clears it on logout (it removes ['provider']) without colliding with the
// public providerProfile(id) key below.
const providerRoot = ['provider'] as const
const providerAccount = (providerId: string) => [...providerRoot, 'account', providerId] as const
const providerOffers = (providerId: string) => [...providerAccount(providerId), 'offers'] as const

export const queryKeys = {
  categories: ['categories'] as const,
  clientRoot,
  client,
  clientPosts,
  clientPostList: (clientId: string, params: QueryParams = {}) =>
    [...clientPosts(clientId), params] as const,
  clientPost: (clientId: string, postId: string) =>
    [...client(clientId), 'post', postId] as const,
  clientJob: (clientId: string, postId: string) =>
    [...client(clientId), 'post', postId, 'lifecycle'] as const,
  postOffers,
  postOffersList: (clientId: string, postId: string, params: QueryParams = {}) =>
    [...postOffers(clientId, postId), params] as const,
  providerProfile: (providerId: string) => ['provider', providerId] as const,
  clientPayments: (clientId: string) => [...client(clientId), 'payments'] as const,
  providerRoot,
  providerAccount,
  providerOffers,
  providerOffersList: (providerId: string, params: QueryParams = {}) =>
    [...providerOffers(providerId), params] as const,
  providerActiveJobs: (providerId: string) => [...providerAccount(providerId), 'jobs'] as const,
  providerEarnings: (providerId: string) => [...providerAccount(providerId), 'earnings'] as const,
  providerEarningsList: (providerId: string, params: QueryParams = {}) =>
    [...providerAccount(providerId), 'earnings', params] as const,
}
