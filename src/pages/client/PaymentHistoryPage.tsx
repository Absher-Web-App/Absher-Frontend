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
      <h1>سجلات الدفع</h1>
      {history.isPending && <ContentSkeleton label="جارٍ تحميل المدفوعات…" />}
      {history.isError && (
        <div className="alert alert--error" role="alert">
          <p>تعذّر تحميل سجل المدفوعات.</p>
          <button
            type="button"
            disabled={history.isFetching}
            onClick={() => void history.refetch()}
          >
            {history.isFetching ? 'جارٍ إعادة المحاولة…' : 'إعادة المحاولة'}
          </button>
        </div>
      )}
      {history.isSuccess && history.data.length === 0 && <p>لا توجد مدفوعات بعد.</p>}
      {history.data && history.data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">الطلب</th>
              <th scope="col">العرض</th>
              <th scope="col">المبلغ</th>
              <th scope="col">الحالة</th>
              <th scope="col">تاريخ الحجز</th>
              <th scope="col">تاريخ التسوية</th>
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
                  {payment.settlementPending && ' · التسوية قيد الانتظار'}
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
