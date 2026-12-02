import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchPaymentHistory } from './payments.api.ts'
import type { PaymentHistorySource } from './payments.types.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { useSession } from '../../../app/providers/session.ts'
import { ACTIVE_REFRESH_MS } from '../../../shared/lib/refresh.ts'

export const paymentHistoryKey = queryKeys.clientPayments

export function paymentHistoryOptions(clientId: string, source: PaymentHistorySource) {
  return queryOptions({
    queryKey: paymentHistoryKey(clientId),
    queryFn: ({ signal }) => fetchPaymentHistory(source, signal),
    refetchInterval: query => query.state.status !== 'error' && query.state.data?.some(payment => payment.status === 'held' || payment.settlementPending) ? ACTIVE_REFRESH_MS : false,
  })
}

export function usePaymentHistory(source: PaymentHistorySource) {
  const session = useSession()
  const clientId = session.status === 'authenticated' && session.user.role === 'client' ? session.user.id : ''
  return useQuery({ ...paymentHistoryOptions(clientId, source), enabled: Boolean(clientId) })
}
