type QueryParams = Readonly<Record<string, string | number | boolean | null | undefined>>

// Prefixes allow invalidation by account, collection, or post.
const clientRoot = ['client'] as const
const providerRoot = ['provider'] as const
const client = (clientId: string) => [...clientRoot, clientId] as const
const clientPosts = (clientId: string) => [...client(clientId), 'posts'] as const
const postOffers = (clientId: string, postId: string) =>
  [...client(clientId), 'offers', postId] as const

export const queryKeys = {
  categories: ['categories'] as const,
  clientRoot,
  providerRoot,
  // Keep private provider data separate from existing public profile keys.
  providerAccount: (providerId: string) => [...providerRoot, 'account', providerId] as const,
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
}
