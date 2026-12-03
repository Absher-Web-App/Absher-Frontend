import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { priceSchema, type FeedFilters } from './feedFilters.schema.ts'

// Public subset of the post DTO. Unknown/private fields are stripped.
export const offerPostStatuses = ['open', 'assigned', 'on_the_way', 'in_progress', 'completed', 'cancelled', 'expired'] as const
export type OfferPostStatus = (typeof offerPostStatuses)[number]

export const publicPostFields = z.object({
  id: z.string().min(1),
  category: z.object({ id: z.string().min(1), nameEn: z.string().min(1) }),
  description: z.string(), city: z.string(), area: z.string(),
  maxPrice: priceSchema,
  timingType: z.enum(['asap', 'scheduled']),
  expiresAt: z.iso.datetime({ offset: true }).nullable(),
  scheduledAt: z.iso.datetime({ offset: true }).nullable(),
  status: z.enum(offerPostStatuses),
  isExpired: z.boolean().optional(),
  offersCount: z.number().int().nonnegative(),
})

const publicPostSchema = publicPostFields.refine(post => post.timingType === 'asap' ? post.expiresAt !== null : post.scheduledAt !== null)

export type PublicPost = z.infer<typeof publicPostSchema>

export function parsePublicPost(value: unknown, postId: string): PublicPost {
  const result = publicPostSchema.safeParse(value)
  if (!result.success || result.data.id !== postId) {
    throw new ApiError('The gateway returned an invalid public post.', { kind: 'invalid-response' })
  }
  return result.data
}
const feedPageSchema = z.object({
  items: z.array(publicPostSchema),
  page: z.number().int().min(1).max(1_000_000),
  pageSize: z.number().int().min(1).max(100),
  total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})
export type OpenPostsPage = z.infer<typeof feedPageSchema>

const cursorFeedPage = z.object({
  data: z.array(publicPostSchema).max(50),
  nextCursor: z.string().min(1).nullable(),
})

export function parseCursorFeedPage(value: unknown, limit: number, cursor: string | null, area?: string) {
  const parsed = cursorFeedPage.safeParse(value)
  if (!parsed.success || parsed.data.data.length > limit ||
    (cursor !== null && parsed.data.nextCursor === cursor) ||
    new Set(parsed.data.data.map(post => post.id)).size !== parsed.data.data.length) {
    throw new ApiError('The gateway returned an invalid open-post page.', { kind: 'invalid-response' })
  }
  const now = Date.now()
  const matchingArea = area?.toLowerCase()
  return {
    items: parsed.data.data.filter(post => isOpenPost(post, now) && (!matchingArea || post.area.toLowerCase() === matchingArea)),
    nextCursor: parsed.data.nextCursor,
  }
}

export function isPostExpired(post: Pick<PublicPost, 'status' | 'isExpired' | 'timingType' | 'expiresAt'>, now: number) {
  return post.status === 'expired' || post.isExpired === true ||
    (post.status === 'open' && post.timingType === 'asap' && (post.expiresAt === null || Date.parse(post.expiresAt) <= now))
}

export function isOpenPost(post: Parameters<typeof isPostExpired>[0], now = Date.now()) {
  return post.status === 'open' && !isPostExpired(post, now)
}

export function parseOpenPostsPage(value: unknown, filters: FeedFilters, now = Date.now()): OpenPostsPage {
  const result = feedPageSchema.safeParse(value)
  if (!result.success || result.data.page !== filters.page || result.data.pageSize !== filters.pageSize ||
    result.data.items.length > filters.pageSize || result.data.items.length > result.data.total ||
    new Set(result.data.items.map(post => post.id)).size !== result.data.items.length) {
    throw new ApiError('The gateway returned an invalid open-post page.', { kind: 'invalid-response' })
  }
  // Preserve server pagination metadata; removing stale rows cannot determine a new total.
  return { ...result.data, items: result.data.items.filter(post => isOpenPost(post, now)) }
}
