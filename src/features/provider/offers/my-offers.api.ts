import { z } from 'zod'
import { publicPostFields } from '../feed/feed.types.ts'
import { priceSchema } from '../feed/feedFilters.schema.ts'
import { ApiError } from '../../../shared/api/apiError.ts'
import {
  activeJobStatuses,
  offerStatusSchema,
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

const postSchema = publicPostFields.partial({ offersCount: true })

const contactSchema = z.object({
  phone: z.string().min(1).nullable(),
  exactAddress: z.string().nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
}).refine(contact => (contact.latitude === null) === (contact.longitude === null))

// z.object strips unknown keys, so extra backend fields never reach the cache.
const offerSchema = z.object({
  id: z.string().min(1),
  offeredPrice: priceSchema,
  status: offerStatusSchema,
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

const gatewayOfferSchema = offerSchema.omit({ clientContact: true }).extend({
  postId: z.string().min(1),
  post: postSchema.extend({
    counterpartyPhone: z.string().trim().min(1).nullish(),
    exactAddress: contactSchema.shape.exactAddress.nullish(),
    latitude: contactSchema.shape.latitude.nullish(),
    longitude: contactSchema.shape.longitude.nullish(),
  }),
}).refine(offer => offer.postId === offer.post.id)
const gatewayPageSchema = pageSchema.omit({ items: true, pageSize: true }).extend({
  data: z.array(gatewayOfferSchema), limit: pageSchema.shape.pageSize.max(MAX_MY_OFFERS_PAGE_SIZE),
})

/** US-10: client contact is visible only for an accepted offer on an active job. */
export function canSeeClientContact(offerStatus: ProviderOfferStatus, postStatus: OfferPostStatus) {
  return offerStatus === 'accepted' && (activeJobStatuses as readonly string[]).includes(postStatus)
}

export function myOffersPath({ page, pageSize }: MyOffersParams): `/${string}` {
  const query = new URLSearchParams({ page: String(page), limit: String(pageSize) })
  return `/offers/mine?${query}`
}

export function createMyOffersSource(
  get: (path: `/${string}`, signal: AbortSignal) => Promise<unknown>,
): MyOffersSource {
  return async (params, signal) => {
    const result = gatewayPageSchema.safeParse(await get(myOffersPath(params), signal))
    if (!result.success || result.data.page !== params.page || result.data.limit !== params.pageSize ||
      result.data.data.length > result.data.limit) {
      throw new ApiError('The gateway returned an invalid offer list.', { kind: 'invalid-response' })
    }
    const { data, limit, page, total } = result.data
    const items = data.map(({ id, offeredPrice, status, createdAt, post: row }) => {
      const { counterpartyPhone, exactAddress, latitude, longitude, ...post } = row
      const hasPoint = latitude != null && longitude != null
      const clientContact = canSeeClientContact(status, post.status) && (counterpartyPhone || exactAddress || hasPoint)
        ? { phone: counterpartyPhone ?? null, exactAddress: exactAddress ?? null,
            latitude: hasPoint ? latitude : null, longitude: hasPoint ? longitude : null }
        : null
      return { id, offeredPrice, status, createdAt, post, clientContact }
    })
    return { items, page, pageSize: limit, total }
  }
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
