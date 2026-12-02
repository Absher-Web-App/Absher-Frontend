import type { OfferPostStatus } from '../offers/offers.types.ts'

/** PAYMENTS.status in the blueprint. */
export const providerPaymentStatuses = ['held', 'released', 'refunded_full', 'split_50_50'] as const
export type ProviderPaymentStatus = typeof providerPaymentStatuses[number]

/**
 * One payment row for this provider, as returned by GET /v1/payments/earnings.
 * Field names follow the PAYMENTS entity and are pending Swagger confirmation.
 * Amounts are exactly what the backend settled; the frontend never computes a payout.
 */
export interface EarningEntry {
  id: string
  postId: string
  offerId: string
  status: ProviderPaymentStatus
  /** The accepted offer price that was put on hold. */
  totalAmount: number
  /** 0 until the backend settles (released or split_50_50). */
  providerPayoutAmount: number
  platformFeeAmount: number
  clientRefundAmount: number
  heldAt: string
  /** null while the payment is still held. */
  settledAt: string | null
  settlementPending?: boolean
  /**
   * The post's current status, if the backend includes it. Lets us show
   * "release pending" for a completed job whose payment is not settled yet.
   */
  postStatus: OfferPostStatus | null
}

/** Totals computed by the backend over the whole history (never from one page). */
export interface EarningsTotals {
  /** Sum of settled provider payouts (released + split_50_50). */
  paidOut: number
  /** Sum of amounts still held for this provider's jobs. */
  held: number
}

export interface EarningsParams {
  page: number
  pageSize: number
}

export interface EarningsPage {
  items: EarningEntry[]
  page: number
  pageSize: number
  total: number
  /** null when the backend does not return totals. */
  totals: EarningsTotals | null
  /** ISO 4217 code if the backend returns one; never assumed. */
  currency: string | null
}

/** Returns the raw GET /v1/payments/earnings response; validated by fetchEarnings. */
export type EarningsSource = (params: EarningsParams, signal: AbortSignal) => Promise<unknown>
