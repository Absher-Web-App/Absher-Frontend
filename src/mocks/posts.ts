import type { CreatePost } from '../features/client/posts/createPost.schema'
import { getSession } from '../features/auth/session'
import { unavailablePost } from '../features/client/posts/posts.types'
import { getMockDatabase } from './runtime'

function database(clientId: string) {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.id !== clientId) throw unavailablePost()
  return getMockDatabase()
}

export function createMockPost(clientId: string, draft: CreatePost, publicationKey?: string) {
  return database(clientId).createPost(draft, publicationKey)
}
export function getMockPost(clientId: string, postId: string) { return database(clientId).getPost(postId) }
export function listMockPosts(clientId: string) { return database(clientId).listPosts() }
export function cancelMockPost(clientId: string, postId: string) { database(clientId).cancelPost(postId) }
