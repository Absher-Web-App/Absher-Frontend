import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import type { PaymentHistoryEntry, PaymentHistorySource } from './payments.types.ts'

const paymentTimestamp = z.iso.datetime({ offset: true }).nullish()
const paymentPage = z.object({
  data: z.array(z.object({
    postId: z.string().min(1), offerId: z.string().min(1), totalAmount: z.number().nonnegative(),
    status: z.enum(['held', 'released', 'refunded_full', 'split_50_50']),
    heldAt: paymentTimestamp, settledAt: paymentTimestamp, settlementPending: z.boolean().optional(),
  })),
  page: z.number().int().positive(),
  limit: z.number().int().min(1).max(50),
  total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})

export function createPaymentHistorySource(
  get: (path: `/${string}`, signal: AbortSignal) => Promise<unknown>,
): PaymentHistorySource {
  return async signal => {
    const entries = new Map<string, PaymentHistoryEntry>()
    const limit = 50
    let lastPage = 1
    for (let page = 1; page <= lastPage; page++) {
      signal.throwIfAborted()
      const parsed = paymentPage.safeParse(await get(`/payments/mine?page=${page}&limit=${limit}`, signal))
      if (!parsed.success || parsed.data.page !== page || parsed.data.limit !== limit || parsed.data.data.length > limit) {
        throw new ApiError('The gateway returned an invalid payment history page.', { kind: 'invalid-response' })
      }
      if (page === 1) lastPage = Math.ceil(parsed.data.total / limit)
      for (const { totalAmount, ...row } of parsed.data.data) {
        if (!entries.has(row.offerId)) entries.set(row.offerId, { ...row, amount: totalAmount })
      }
      if (parsed.data.data.length === 0 || page * limit >= parsed.data.total) break
    }
    return [...entries.values()]
  }
}

export async function fetchPaymentHistory(
  source: PaymentHistorySource,
  signal: AbortSignal,
): Promise<PaymentHistoryEntry[]> {
  const rows = await source(signal)

  return rows.map(({ postId, offerId, amount, status, heldAt, settledAt, settlementPending }) => ({
    postId,
    offerId,
    amount,
    status,
    ...(heldAt ? { heldAt } : {}),
    ...(settledAt ? { settledAt } : {}),
    ...(status === 'held' && settlementPending ? { settlementPending: true } : {}),
  }))
}
