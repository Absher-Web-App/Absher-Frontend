import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchPaymentHistory } from './payments.api.ts'
import type { PaymentHistorySource } from './payments.types.ts'

export const paymentHistoryKey = ['client', 'payments'] as const

export function paymentHistoryOptions(source: PaymentHistorySource) {
  return queryOptions({
    queryKey: paymentHistoryKey,
    queryFn: ({ signal }) => fetchPaymentHistory(source, signal),
  })
}

export function usePaymentHistory(source: PaymentHistorySource) {
  return useQuery(paymentHistoryOptions(source))
}
