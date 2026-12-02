import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'

const statusSchema = z.enum(['open', 'assigned', 'on_the_way', 'in_progress', 'completed', 'cancelled'])
export type PostStatus = z.infer<typeof statusSchema>

// Fields consumed from the backend's PostResponseDto. Zod drops unrequested
// fields, including counterpartyPhone, before anything reaches the query cache.
const summarySchema = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  category: z.object({ id: z.string().min(1), nameEn: z.string().min(1) }),
  description: z.string(),
  city: z.string(),
  area: z.string(),
  maxPrice: z.number().positive(),
  timingType: z.enum(['asap', 'scheduled']),
  expiresAt: z.iso.datetime({ offset: true }).nullable(),
  scheduledAt: z.iso.datetime({ offset: true }).nullable(),
  status: statusSchema,
  isExpired: z.boolean(),
  offersCount: z.number().int().nonnegative(),
})

const detailSchema = summarySchema.extend({
  exactAddress: z.string().nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
}).refine(post => (post.latitude === null) === (post.longitude === null))

export type OwnedPostSummary = z.infer<typeof summarySchema>
export type OwnedPost = z.infer<typeof detailSchema>

export function unavailablePost() {
  return new ApiError('This post is unavailable.', {
    kind: 'http', status: 404, body: undefined, retryAfter: null,
  })
}

export function parseOwnedPostList(value: unknown, clientId: string): OwnedPostSummary[] {
  const result = z.array(summarySchema).safeParse(value)
  if (!result.success) {
    throw new ApiError('The gateway returned an invalid post list.', { kind: 'invalid-response' })
  }
  if (result.data.some(post => post.clientId !== clientId)) throw unavailablePost()
  return result.data
}

export function parseOwnedPost(value: unknown, clientId: string, postId: string): OwnedPost {
  const result = detailSchema.safeParse(value)
  if (!result.success) {
    throw new ApiError('The gateway returned an invalid post.', { kind: 'invalid-response' })
  }
  if (result.data.clientId !== clientId || result.data.id !== postId) throw unavailablePost()
  return result.data
}
