import type { JobAction } from './jobs.rules.ts'
import type { JobActionSource } from './jobs.types.ts'

/** POST /v1/posts/:id/depart (blueprint US-10). The actor comes from the JWT, never the body. */
export function jobActionPath(postId: string, action: JobAction): `/${string}` {
  return `/posts/${encodeURIComponent(postId)}/${action}`
}

export function createJobActionSource(post: (path: `/${string}`) => Promise<unknown>): JobActionSource {
  return async (postId, action) => {
    await post(jobActionPath(postId, action))
  }
}
