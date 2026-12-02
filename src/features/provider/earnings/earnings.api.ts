import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { offerPostStatuses } from '../offers/offers.types.ts'
import { providerPaymentStatuses } from './earnings.types.ts'
import type { EarningsPage, EarningsParams, EarningsSource } from './earnings.types.ts'

export const MAX_EARNINGS_PAGE_SIZE = 50

const timestamp = z.iso.datetime({ offset: true })
const amount = z.number().nonnegative()

// z.object strips unknown keys: client data or internal payment fields never reach the cache.
const entrySchema = z.object({
  id: z.string().min(1),
  postId: z.string().min(1),
  offerId: z.string().min(1),
  status: z.enum(providerPaymentStatuses),
  totalAmount: z.number().positive(),
  providerPayoutAmount: amount,
  platformFeeAmount: amount,
  clientRefundAmount: amount,
  heldAt: timestamp,
  settledAt: timestamp.nullable(),
  settlementPending: z.boolean().optional(),
  postStatus: z.enum(offerPostStatuses).nullish().transform(value => value ?? null),
}).refine(entry => (entry.status === 'held') === (entry.settledAt === null), {
  message: 'A held payment has no settlement time; a settled one must have it.',
})

const pageSchema = z.object({
  items: z.array(entrySchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totals: z.object({ paidOut: amount, held: amount }).nullish().transform(value => value ?? null),
  currency: z.string().regex(/^[A-Z]{3}$/).nullish().transform(value => value ?? null),
})

const gatewayEarningsSchema = z.object({
  totalEarned: amount,
  heldPending: amount,
  currency: pageSchema.shape.currency,
  payouts: pageSchema.pick({ page: true, total: true }).extend({
    data: z.array(entrySchema), limit: pageSchema.shape.pageSize.max(MAX_EARNINGS_PAGE_SIZE),
  }),
})

export function earningsPath({ page, pageSize }: EarningsParams): `/${string}` {
  const query = new URLSearchParams({ page: String(page), limit: String(pageSize) })
  return `/payments/earnings?${query}`
}

export function createEarningsSource(
  get: (path: `/${string}`, signal: AbortSignal) => Promise<unknown>,
): EarningsSource {
  return async (params, signal) => {
    const result = gatewayEarningsSchema.safeParse(await get(earningsPath(params), signal))
    if (!result.success) throw new ApiError('The gateway returned an invalid earnings list.', { kind: 'invalid-response' })
    const { totalEarned, heldPending, currency, payouts: { data, limit, page, total } } = result.data
    if (page !== params.page || limit !== params.pageSize || data.length > limit) {
      throw new ApiError('The gateway returned an invalid earnings list.', { kind: 'invalid-response' })
    }
    return { items: data, page, pageSize: limit, total, currency, totals: { paidOut: totalEarned, held: heldPending } }
  }
}

export async function fetchEarnings(source: EarningsSource, params: EarningsParams, signal: AbortSignal): Promise<EarningsPage> {
  const { page, pageSize } = params
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new RangeError('The page must be a positive integer.')
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_EARNINGS_PAGE_SIZE) {
    throw new RangeError(`The page size must be between 1 and ${MAX_EARNINGS_PAGE_SIZE}.`)
  }
  const result = pageSchema.safeParse(await source({ page, pageSize }, signal))
  if (!result.success) {
    throw new ApiError('The gateway returned an invalid earnings list.', { kind: 'invalid-response' })
  }
  return result.data
}
