import { Link } from 'react-router'
import { usePaymentHistory } from '../../features/client/payments/payments.queries.ts'
import type { PaymentStatus } from '../../features/client/payments/payments.types.ts'
import { paymentSource } from '../../features/client/clientSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { Badge, CheckIcon, ClockIcon, EmptyState, PageBody, PageHero, ReceiptIcon, RefreshButton, SectionHead, StatTile, WalletIcon, type Tone } from '../../layouts/PageParts'

const statusView: Record<PaymentStatus, { label: string; tone: Tone }> = {
  held: { label: 'محجوز', tone: 'waiting' },
  released: { label: 'تم التحويل للمزوّد', tone: 'active' },
  refunded_full: { label: 'مسترد بالكامل', tone: 'completed' },
  split_50_50: { label: 'مقسوم 50/50', tone: 'expired' },
}

const amount = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const shortId = (id: string) => (id.length > 10 ? id.slice(0, 8) + '…' : id)

function PaymentDate({ value }: { value?: string | null }) {
  return value ? <time dateTime={value}>{new Date(value).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' })}</time> : <>—</>
}

export function PaymentHistoryPage() {
  const history = usePaymentHistory(paymentSource)
  const payments = history.data ?? []
  const count = (status: PaymentStatus) => payments.filter(payment => payment.status === status).length

  return (
    <>
      <PageHero
        title="سجلات الدفع"
        subtitle="تابع كل مبلغ دفعته: ما زال محجوزًا لمهمة جارية، وما حُوّل للمزوّد، وما استُرد لك."
        back={{ to: '/client', label: 'طلباتي' }}
      />

      <PageBody>
        {history.isPending && <ContentSkeleton label="جارٍ تحميل المدفوعات…" />}
        {history.isError && (
          <EmptyState role="alert" title="تعذّر تحميل سجل المدفوعات.">
            <button type="button" className="landing-button landing-button-navy" disabled={history.isFetching} onClick={() => void history.refetch()}>
              {history.isFetching ? 'جارٍ إعادة المحاولة…' : 'إعادة المحاولة'}
            </button>
          </EmptyState>
        )}
        {history.isSuccess && payments.length === 0 && (
          <EmptyState icon={<WalletIcon />} title="لا توجد مدفوعات بعد.">
            <p>يُحجز المبلغ عند قبولك لعرض أحد المزودين، وسيظهر هنا تلقائيًا.</p>
          </EmptyState>
        )}
        {payments.length > 0 && (
          <>
            <div className="app-stat-grid">
              <StatTile icon={<ReceiptIcon />} label="عدد العمليات" value={payments.length} />
              <StatTile icon={<ClockIcon />} tone="amber" label="محجوزة حاليًا" value={count('held')} hint="لمهام لم تكتمل بعد" />
              <StatTile icon={<CheckIcon />} tone="lime" label="محوّلة للمزودين" value={count('released')} />
              <StatTile icon={<WalletIcon />} tone="sky" label="مستردة أو مقسومة" value={count('refunded_full') + count('split_50_50')} />
            </div>

            <SectionHead
              title="كل العمليات"
              action={<RefreshButton busy={history.isFetching} onClick={() => void history.refetch()} />}
            />
            <div className="app-table-card">
              <div className="app-table-scroll">
                <table className="app-table">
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
                    {payments.map(payment => {
                      const view = statusView[payment.status]
                      return (
                        <tr key={payment.offerId + ':' + payment.postId}>
                          <td data-label="الطلب">
                            <Link to={'/client/posts/' + encodeURIComponent(payment.postId)} title={payment.postId}>
                              <span className="app-ref">{shortId(payment.postId)}</span>
                            </Link>
                          </td>
                          <td data-label="العرض"><span className="app-ref" title={payment.offerId}>{shortId(payment.offerId)}</span></td>
                          <td data-label="المبلغ"><span className="app-amount">{amount.format(payment.amount)}</span></td>
                          <td data-label="الحالة">
                            <Badge tone={view.tone}>{view.label}</Badge>
                            {payment.settlementPending && <small>التسوية قيد الانتظار</small>}
                          </td>
                          <td data-label="تاريخ الحجز"><PaymentDate value={payment.heldAt} /></td>
                          <td data-label="تاريخ التسوية"><PaymentDate value={payment.settledAt} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </PageBody>
    </>
  )
}
