import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import {
  activeJobStatuses,
  offerPostStatuses,
  providerOfferStatuses,
} from './offers.types.ts'
import type {
  MyOffersPage,
  MyOffersParams,
  MyOffersSource,
  OfferPostStatus,
  ProviderOfferStatus,
} from './offers.types.ts'

export const MAX_MY_OFFERS_PAGE_SIZE = 50

const timestamp = z.iso.datetime({ offset: true })

const postSchema = z.object({
  id: z.string().min(1),
  status: z.enum(offerPostStatuses),
  category: z.object({ id: z.string().min(1), nameEn: z.string().min(1) }),
  description: z.string(),
  city: z.string(),
  area: z.string(),
  maxPrice: z.number().positive(),
  timingType: z.enum(['asap', 'scheduled']),
  expiresAt: timestamp.nullable(),
  scheduledAt: timestamp.nullable(),
})

const contactSchema = z.object({
  phone: z.string().min(1),
  exactAddress: z.string().nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
}).refine(contact => (contact.latitude === null) === (contact.longitude === null))

// z.object strips unknown keys, so extra backend fields never reach the cache.
const offerSchema = z.object({
  id: z.string().min(1),
  offeredPrice: z.number().positive(),
  status: z.enum(providerOfferStatuses),
  createdAt: timestamp,
  post: postSchema,
  clientContact: contactSchema.nullish(),
})

const pageSchema = z.object({
  items: z.array(offerSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
})

/** US-10: client contact is visible only for an accepted offer on an active job. */
export function canSeeClientContact(offerStatus: ProviderOfferStatus, postStatus: OfferPostStatus) {
  return offerStatus === 'accepted' && (activeJobStatuses as readonly string[]).includes(postStatus)
}

export function myOffersPath({ page, pageSize }: MyOffersParams): `/${string}` {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  return `/offers/mine?${query}`
}

export function createMyOffersSource(
  get: (path: `/${string}`, signal: AbortSignal) => Promise<unknown>,
): MyOffersSource {
  return (params, signal) => get(myOffersPath(params), signal)
}

export async function fetchMyOffers(
  source: MyOffersSource,
  params: MyOffersParams,
  signal: AbortSignal,
): Promise<MyOffersPage> {
  const { page, pageSize } = params
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new RangeError('The page must be a positive integer.')
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_MY_OFFERS_PAGE_SIZE) {
    throw new RangeError(`The page size must be between 1 and ${MAX_MY_OFFERS_PAGE_SIZE}.`)
  }

  const result = pageSchema.safeParse(await source({ page, pageSize }, signal))
  if (!result.success) {
    throw new ApiError('The gateway returned an invalid offer list.', { kind: 'invalid-response' })
  }

  return {
    ...result.data,
    items: result.data.items.map(offer => ({
      ...offer,
      // Defense in depth: never cache private contact outside an active accepted job,
      // even if the backend sends it by mistake.
      clientContact: canSeeClientContact(offer.status, offer.post.status)
        ? offer.clientContact ?? null
        : null,
    })),
  }
}
