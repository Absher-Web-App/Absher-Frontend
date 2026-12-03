import { paymentStatusLabels } from '../../features/client/payments/payments.labels.ts'
import { usePaymentHistory } from '../../features/client/payments/payments.queries.ts'
import { paymentSource } from '../../features/client/clientSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

function PaymentDate({ value }: { value?: string | null }) {
  return value ? <time dateTime={value}>{new Date(value).toLocaleString()}</time> : '—'
}

export function PaymentHistoryPage() {
  const history = usePaymentHistory(paymentSource)

  return (
    <section>
      <h1>Payment history</h1>
      {history.isPending && <ContentSkeleton label="Loading payments…" />}
      {history.isError && (
        <>
          <p role="alert">Could not load payment history.</p>
          <button
            type="button"
            disabled={history.isFetching}
            onClick={() => void history.refetch()}
          >
            {history.isFetching ? 'Retrying…' : 'Retry'}
          </button>
        </>
      )}
      {history.isSuccess && history.data.length === 0 && <p>No payments yet.</p>}
      {history.data && history.data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">Post</th>
              <th scope="col">Offer</th>
              <th scope="col">Amount</th>
              <th scope="col">Status</th>
              <th scope="col">Held at</th>
              <th scope="col">Settled at</th>
            </tr>
          </thead>
          <tbody>
            {history.data.map((payment) => (
              <tr key={payment.offerId + ':' + payment.postId}>
                <td>{payment.postId}</td>
                <td>{payment.offerId}</td>
                <td>{payment.amount}</td>
                <td>
                  {paymentStatusLabels[payment.status]}
                  {payment.settlementPending && ' · Settlement pending'}
                </td>
                <td><PaymentDate value={payment.heldAt} /></td>
                <td><PaymentDate value={payment.settledAt} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
