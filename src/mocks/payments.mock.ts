import type { PaymentHistoryEntry } from '../features/client/payments/payments.types.ts'

export const mockPaymentHistory: readonly PaymentHistoryEntry[] = [
  {
    postId: 'sample-delivery',
    offerId: 'sample-offer-1',
    amount: 150,
    status: 'held',
    heldAt: '2026-11-27T13:00:00Z',
  },
  {
    postId: 'sample-installation',
    offerId: 'sample-offer-2',
    amount: 175,
    status: 'released',
    heldAt: '2026-11-26T08:00:00Z',
    settledAt: '2026-11-26T13:00:00Z',
  },
  {
    postId: 'sample-assembly',
    offerId: 'sample-offer-3',
    amount: 120,
    status: 'refunded_full',
    heldAt: '2026-11-25T09:00:00Z',
    settledAt: '2026-11-25T09:10:00Z',
  },
  {
    postId: 'sample-repair',
    offerId: 'sample-offer-4',
    amount: 160,
    status: 'split_50_50',
    heldAt: '2026-11-24T07:00:00Z',
    settledAt: '2026-11-24T08:00:00Z',
  },
]
