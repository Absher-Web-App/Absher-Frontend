import { onTheWayCancellationSplit } from '../../features/provider/jobs/jobs.rules.ts'
import type { EarningEntry, EarningsPage, EarningsParams } from '../../features/provider/earnings/earnings.types.ts'
import type { MyOffer } from '../../features/provider/offers/offers.types.ts'
import { activeJobStatuses } from '../../features/provider/offers/offers.types.ts'

/**
 * MOCK ONLY. The real platform fee is decided and returned by the backend;
 * the frontend never computes it. 10% just makes the demo numbers visible.
 */
const MOCK_PLATFORM_FEE_RATE = 0.1

/** A stored payment row; postId/postStatus are joined from the offer at read time. */
export type MockPayment = Omit<EarningEntry, 'postId' | 'postStatus'>

const cents = (amount: number) => Math.round(amount * 100)
const fromCents = (value: number) => value / 100
const dayAfter = (iso: string) => new Date(Date.parse(iso) + 86_400_000).toISOString()

function held(offer: MyOffer): MockPayment {
  return {
    id: `payment-${offer.id}`, offerId: offer.id, status: 'held',
    totalAmount: Number(offer.offeredPrice), providerPayoutAmount: 0, platformFeeAmount: 0, clientRefundAmount: 0,
    heldAt: offer.createdAt, settledAt: null,
  }
}

/** Client completed and the backend settled: total minus platform fee to the provider. */
export function release(payment: MockPayment, settledAt: string): MockPayment {
  const fee = Math.round(cents(payment.totalAmount) * MOCK_PLATFORM_FEE_RATE)
  return {
    ...payment, status: 'released', settledAt,
    platformFeeAmount: fromCents(fee),
    providerPayoutAmount: fromCents(cents(payment.totalAmount) - fee),
  }
}

/** Cancelled while assigned: 100% back to the client. */
export function refundFull(payment: MockPayment, settledAt: string): MockPayment {
  return { ...payment, status: 'refunded_full', settledAt, clientRefundAmount: payment.totalAmount }
}

/** Cancelled while on the way: providerCents = round(total / 2), the rest refunded (US-11). */
export function split(payment: MockPayment, settledAt: string): MockPayment {
  const { providerPayout, clientRefund } = onTheWayCancellationSplit(payment.totalAmount)
  return {
    ...payment, status: 'split_50_50', settledAt,
    providerPayoutAmount: providerPayout,
    clientRefundAmount: clientRefund,
  }
}

/**
 * One payment per accepted offer, consistent with the offer fixtures:
 * active job -> held, completed -> released, cancelled -> refunded_full
 * (or split_50_50 when listed in `splitOffers`). Other offers never had a hold.
 */
export function seedPayments(offers: readonly MyOffer[], splitOffers: readonly string[] = []): MockPayment[] {
  return offers.flatMap(offer => {
    if (offer.status === 'accepted' && (activeJobStatuses as readonly string[]).includes(offer.post.status)) return [held(offer)]
    if (offer.status === 'accepted' && offer.post.status === 'completed') return [release(held(offer), dayAfter(offer.createdAt))]
    if (offer.status === 'cancelled') {
      return [splitOffers.includes(offer.id) ? split(held(offer), dayAfter(offer.createdAt)) : refundFull(held(offer), dayAfter(offer.createdAt))]
    }
    return []
  })
}

/** Simulates GET /v1/payments/earnings over the store's current state. */
export function earningsPage(payments: readonly MockPayment[], offers: readonly MyOffer[], { page, pageSize }: EarningsParams): EarningsPage {
  const postOf = new Map(offers.map(offer => [offer.id, offer.post]))
  const rows: EarningEntry[] = payments
    .map(payment => ({
      ...payment,
      postId: postOf.get(payment.offerId)?.id ?? 'unknown-post',
      postStatus: postOf.get(payment.offerId)?.status ?? null,
    }))
    .sort((a, b) => b.heldAt.localeCompare(a.heldAt) || b.id.localeCompare(a.id))
  const settledPayouts = rows.filter(row => row.status === 'released' || row.status === 'split_50_50')
  const start = (page - 1) * pageSize
  return {
    items: structuredClone(rows.slice(start, start + pageSize)),
    page, pageSize, total: rows.length,
    totals: {
      paidOut: fromCents(settledPayouts.reduce((sum, row) => sum + cents(row.providerPayoutAmount), 0)),
      held: fromCents(rows.filter(row => row.status === 'held').reduce((sum, row) => sum + cents(row.totalAmount), 0)),
    },
    // The blueprint does not name a currency, so the mock does not invent one.
    currency: null,
  }
}
