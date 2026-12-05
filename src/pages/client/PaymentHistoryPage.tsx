import { useMemo } from 'react'
import { Link } from 'react-router'
import { usePaymentHistory } from '../../features/client/payments/payments.queries.ts'
import type { PaymentStatus } from '../../features/client/payments/payments.types.ts'
import { paymentSource } from '../../features/client/clientSources'
import { useLang, type Text } from '../../shared/i18n/i18n'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { Badge, CheckIcon, ClockIcon, EmptyState, PageBody, PageHero, ReceiptIcon, RefreshButton, SectionHead, StatTile, WalletIcon, type Tone } from '../../layouts/PageParts'

const statusView: Record<PaymentStatus, { label: Text; tone: Tone }> = {
  held: { label: { ar: 'محجوز', en: 'Held' }, tone: 'waiting' },
  released: { label: { ar: 'تم التحويل للمزوّد', en: 'Paid to provider' }, tone: 'active' },
  refunded_full: { label: { ar: 'مسترد بالكامل', en: 'Fully refunded' }, tone: 'completed' },
  split_50_50: { label: { ar: 'مقسوم 50/50', en: 'Split 50/50' }, tone: 'expired' },
}

const amount = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const shortId = (id: string) => (id.length > 10 ? id.slice(0, 8) + '…' : id)

function PaymentDate({ value }: { value?: string | null }) {
  const { locale } = useLang()
  const format = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }), [locale])
  return value ? <time dateTime={value}>{format.format(new Date(value))}</time> : <>—</>
}

export function PaymentHistoryPage() {
  const { tr, t } = useLang()
  const history = usePaymentHistory(paymentSource)
  const payments = history.data ?? []
  const count = (status: PaymentStatus) => payments.filter(payment => payment.status === status).length
  const columns = {
    post: tr('الطلب', 'Request'),
    offer: tr('العرض', 'Offer'),
    amount: tr('المبلغ', 'Amount'),
    status: tr('الحالة', 'Status'),
    heldAt: tr('تاريخ الحجز', 'Held on'),
    settledAt: tr('تاريخ التسوية', 'Settled on'),
  }

  return (
    <>
      <PageHero
        title={tr('سجلات الدفع', 'Payment history')}
        subtitle={tr('تابع كل مبلغ دفعته: ما زال محجوزًا لمهمة جارية، وما حُوّل للمزوّد، وما استُرد لك.', 'Track every amount you paid: what is held for an ongoing task, what went to the provider, and what was refunded to you.')}
        back={{ to: '/client', label: tr('طلباتي', 'My requests') }}
      />

      <PageBody>
        {history.isPending && <ContentSkeleton label={tr('جارٍ تحميل المدفوعات…', 'Loading payments…')} />}
        {history.isError && (
          <EmptyState role="alert" title={tr('تعذّر تحميل سجل المدفوعات.', "Couldn't load your payment history.")}>
            <button type="button" className="landing-button landing-button-navy" disabled={history.isFetching} onClick={() => void history.refetch()}>
              {history.isFetching ? tr('جارٍ إعادة المحاولة…', 'Retrying…') : tr('إعادة المحاولة', 'Try again')}
            </button>
          </EmptyState>
        )}
        {history.isSuccess && payments.length === 0 && (
          <EmptyState icon={<WalletIcon />} title={tr('لا توجد مدفوعات بعد.', 'No payments yet.')}>
            <p>{tr('يُحجز المبلغ عند قبولك لعرض أحد المزودين، وسيظهر هنا تلقائيًا.', "The amount is held when you accept a provider's offer, and it will show up here automatically.")}</p>
          </EmptyState>
        )}
        {payments.length > 0 && (
          <>
            <div className="app-stat-grid">
              <StatTile icon={<ReceiptIcon />} label={tr('عدد العمليات', 'Transactions')} value={payments.length} />
              <StatTile icon={<ClockIcon />} tone="amber" label={tr('محجوزة حاليًا', 'Currently held')} value={count('held')} hint={tr('لمهام لم تكتمل بعد', 'For tasks not yet complete')} />
              <StatTile icon={<CheckIcon />} tone="lime" label={tr('محوّلة للمزودين', 'Paid to providers')} value={count('released')} />
              <StatTile icon={<WalletIcon />} tone="sky" label={tr('مستردة أو مقسومة', 'Refunded or split')} value={count('refunded_full') + count('split_50_50')} />
            </div>

            <SectionHead
              title={tr('كل العمليات', 'All transactions')}
              action={<RefreshButton busy={history.isFetching} onClick={() => void history.refetch()} />}
            />
            <div className="app-table-card">
              <div className="app-table-scroll">
                <table className="app-table">
                  <thead>
                    <tr>
                      <th scope="col">{columns.post}</th>
                      <th scope="col">{columns.offer}</th>
                      <th scope="col">{columns.amount}</th>
                      <th scope="col">{columns.status}</th>
                      <th scope="col">{columns.heldAt}</th>
                      <th scope="col">{columns.settledAt}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map(payment => {
                      const view = statusView[payment.status]
                      return (
                        <tr key={payment.offerId + ':' + payment.postId}>
                          <td data-label={columns.post}>
                            <Link to={'/client/posts/' + encodeURIComponent(payment.postId)} title={payment.postId}>
                              <span className="app-ref">{shortId(payment.postId)}</span>
                            </Link>
                          </td>
                          <td data-label={columns.offer}><span className="app-ref" title={payment.offerId}>{shortId(payment.offerId)}</span></td>
                          <td data-label={columns.amount}><span className="app-amount">{amount.format(payment.amount)}</span></td>
                          <td data-label={columns.status}>
                            <Badge tone={view.tone}>{t(view.label)}</Badge>
                            {payment.settlementPending && <small>{tr('التسوية قيد الانتظار', 'Settlement pending')}</small>}
                          </td>
                          <td data-label={columns.heldAt}><PaymentDate value={payment.heldAt} /></td>
                          <td data-label={columns.settledAt}><PaymentDate value={payment.settledAt} /></td>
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
