export type PaymentStatus = 'held' | 'released' | 'refunded_full' | 'split_50_50'

export interface PaymentHistoryEntry {
  postId: string
  offerId: string
  amount: number
  status: PaymentStatus
  heldAt?: string | null
  settledAt?: string | null
  settlementPending?: boolean
}

export type PaymentHistorySource = (signal: AbortSignal) => Promise<readonly PaymentHistoryEntry[]>
