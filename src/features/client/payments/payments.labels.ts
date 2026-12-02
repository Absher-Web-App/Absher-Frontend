import type { PaymentStatus } from './payments.types.ts'

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  held: 'Held',
  released: 'Released',
  refunded_full: 'Fully refunded',
  split_50_50: '50/50 split confirmed',
}
