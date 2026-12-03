import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { EarningsTotalsView } from '../../features/provider/earnings/components/EarningsTotalsView'
import { EARNINGS_PAGE_SIZE, useEarnings } from '../../features/provider/earnings/earnings.queries'
import { formatAmount, getEarningInfo } from '../../features/provider/earnings/earnings.rules'
import { earningsSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : '—')

export function EarningsPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const [page, setPage] = useState(1)
  const query = useEarnings({ page, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)

  return (
    <section>
      <p><Link to="/provider">→ لوحتي</Link></p>
      <h1>الأرباح</h1>

      {!isProvider ? (
        <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض أرباحك.</p>
      ) : query.isPending ? (
        <ContentSkeleton label="جارٍ تحميل أرباحك…" />
      ) : query.isError ? (
        <div className="alert alert--error" role="alert">
          <p>{describeLoadError(query.error, 'earnings')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
        </div>
      ) : query.data.total === 0 ? (
        <p>لا توجد مدفوعات بعد. يُحجز المبلغ عندما يقبل العميل أحد عروضك.</p>
      ) : (
        <>
          <EarningsTotalsView page={query.data} />
          <table>
            <thead>
              <tr><th>العمل</th><th>الحالة</th><th>المبلغ المحجوز</th><th>رسوم المنصة</th><th>مستحقاتك</th><th>المسترد للعميل</th><th>تاريخ الحجز</th><th>تاريخ التسوية</th></tr>
            </thead>
            <tbody>
              {query.data.items.map(entry => {
                const info = getEarningInfo(entry)
                const money = (amount: number) => formatAmount(amount, query.data.currency)
                return (
                  <tr key={entry.id}>
                    <td>{entry.postId}</td>
                    <td><strong>{info.label}</strong><br /><small>{info.description}</small></td>
                    <td>{money(entry.totalAmount)}</td>
                    <td>{info.payout === null ? '—' : money(entry.platformFeeAmount)}</td>
                    <td>{info.payout === null ? <em>لم تتم التسوية بعد</em> : <strong>{money(info.payout)}</strong>}</td>
                    <td>{info.payout === null ? '—' : money(entry.clientRefundAmount)}</td>
                    <td>{date(entry.heldAt)}</td>
                    <td>{date(entry.settledAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p>
            <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</button>{' '}
            صفحة {page} من {Math.max(1, Math.ceil(query.data.total / EARNINGS_PAGE_SIZE))}{' '}
            <button type="button" disabled={page * EARNINGS_PAGE_SIZE >= query.data.total} onClick={() => setPage(p => p + 1)}>التالي</button>{' '}
            <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>تحديث</button>
            {query.isFetching ? ' جارٍ التحديث…' : ''}
          </p>
          <p><small>المبالغ كما سوّاها الخادم تمامًا، ولا تظهر العملة إلا إذا أرسلها الخادم.</small></p>
        </>
      )}
    </section>
  )
}
