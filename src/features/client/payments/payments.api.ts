import type { PaymentHistoryEntry, PaymentHistorySource } from './payments.types.ts'

export function createPaymentHistorySource(
  get: (path: string, signal: AbortSignal) => Promise<readonly PaymentHistoryEntry[]>,
): PaymentHistorySource {
  return (signal) => get('/v1/payments/mine', signal)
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
