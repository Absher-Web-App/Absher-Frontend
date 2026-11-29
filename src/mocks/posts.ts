import { getSession, subscribeSession } from '../features/auth/session'
import type { CreatePost } from '../features/client/posts/createPost.schema'
import { type OwnedPost, unavailablePost } from '../features/client/posts/posts.types'
import { ApiError } from '../shared/api/apiError'
import { mockCategories } from './categories'

const posts = new Map<string, OwnedPost>()
let owner: string | undefined

// Keep the mock database only for the current login, independently of query GC.
const unsubscribe = subscribeSession(() => {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.id !== owner || session.user.role !== 'client') {
    posts.clear()
    owner = undefined
  }
})
if (import.meta.hot) import.meta.hot.dispose(unsubscribe)

function assertOwner(clientId: string) {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'client' || session.user.id !== clientId) {
    throw unavailablePost()
  }
  owner = clientId
}

export function createMockPost(clientId: string, draft: CreatePost) {
  assertOwner(clientId)
  const category = mockCategories.find(item => item.id === draft.categoryId && item.isActive)
  if (!category) throw new Error('Choose an available category.')
  const id = crypto.randomUUID()
  posts.set(id, {
    id, clientId, category: { id: category.id, nameEn: category.nameEn },
    description: draft.description, city: draft.city, area: draft.area,
    exactAddress: draft.exact_address, latitude: draft.latitude, longitude: draft.longitude,
    maxPrice: draft.max_price, timingType: draft.timing_type,
    expiresAt: draft.expires_at, scheduledAt: draft.scheduled_at,
    status: 'open', isExpired: false, offersCount: 0,
  })
  return { id }
}

export function getMockPost(clientId: string, postId: string) {
  assertOwner(clientId)
  const post = posts.get(postId)
  if (!post || post.clientId !== clientId) throw unavailablePost()
  const isExpired = post.status === 'open' && post.timingType === 'asap' &&
    post.expiresAt !== null && Date.parse(post.expiresAt) <= Date.now()
  return { ...post, isExpired }
}

export function listMockPosts(clientId: string) {
  assertOwner(clientId)
  return Array.from(posts.keys(), postId => getMockPost(clientId, postId)).reverse()
}

export function cancelMockPost(clientId: string, postId: string) {
  const post = getMockPost(clientId, postId)
  if (post.status !== 'open') {
    throw new ApiError('Only open posts can be cancelled.', {
      kind: 'http', status: 409, body: undefined, retryAfter: null,
    })
  }
  posts.set(postId, { ...post, status: 'cancelled', isExpired: false })
}
