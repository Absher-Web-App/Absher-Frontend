import { useState } from 'react'
import { useSession } from '../../app/providers/session'
import { EarningsTotalsView } from '../../features/provider/earnings/components/EarningsTotalsView'
import { EARNINGS_PAGE_SIZE, useEarnings } from '../../features/provider/earnings/earnings.queries'
import { formatAmount, getEarningInfo } from '../../features/provider/earnings/earnings.rules'
import { earningViewCopy, formatDateTime, loadErrorMessage } from '../../features/provider/providerLabels'
import { earningsSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { Badge, EmptyState, PageBody, PageHero, Pager, RefreshButton, SectionHead, WalletIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function EarningsPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const [page, setPage] = useState(1)
  const query = useEarnings({ page, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title="الأرباح"
        subtitle="ما حُوّل لك، وما زال محجوزًا لأعمال جارية، وتفاصيل كل عملية بعد رسوم المنصة."
        back={{ to: '/provider', label: 'لوحتي' }}
      />

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض أرباحك.</p>
        ) : query.isPending ? (
          <ContentSkeleton label="جارٍ تحميل أرباحك…" />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, 'أرباحك')}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
          </EmptyState>
        ) : query.data.total === 0 ? (
          <EmptyState icon={<WalletIcon />} title="لا توجد مدفوعات بعد.">
            <p>يُحجز المبلغ عندما يقبل العميل أحد عروضك، ويظهر هنا تلقائيًا.</p>
          </EmptyState>
        ) : (
          <>
            <EarningsTotalsView page={query.data} />
            <SectionHead
              title="سجل العمليات"
              action={<RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />}
            />
            <div className="app-table-card">
              <div className="app-table-scroll">
                <table className="app-table">
                  <thead>
                    <tr>
                      <th scope="col">العمل</th>
                      <th scope="col">الحالة</th>
                      <th scope="col">المبلغ المحجوز</th>
                      <th scope="col">رسوم المنصة</th>
                      <th scope="col">مستحقاتك</th>
                      <th scope="col">المسترد للعميل</th>
                      <th scope="col">تاريخ الحجز</th>
                      <th scope="col">تاريخ التسوية</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.items.map(entry => {
                      const info = getEarningInfo(entry)
                      const view = earningViewCopy[info.view]
                      const money = (amount: number) => formatAmount(amount, query.data.currency)
                      return (
                        <tr key={entry.id}>
                          <td data-label="العمل"><span className="app-ref" title={entry.postId}>{entry.postId}</span></td>
                          <td data-label="الحالة"><Badge tone={view.tone}>{view.label}</Badge><small>{view.description}</small></td>
                          <td data-label="المبلغ المحجوز"><span className="app-amount">{money(entry.totalAmount)}</span></td>
                          <td data-label="رسوم المنصة">{info.payout === null ? '—' : money(entry.platformFeeAmount)}</td>
                          <td data-label="مستحقاتك">
                            {info.payout === null ? <em className="app-muted">لم تتم التسوية بعد</em> : <span className="app-amount" data-tone="lime">{money(info.payout)}</span>}
                          </td>
                          <td data-label="المسترد للعميل">{info.payout === null ? '—' : money(entry.clientRefundAmount)}</td>
                          <td data-label="تاريخ الحجز">{formatDateTime(entry.heldAt)}</td>
                          <td data-label="تاريخ التسوية">{formatDateTime(entry.settledAt)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="app-table-note">المبالغ كما سوّاها الخادم تمامًا، ولا تظهر العملة إلا إذا أرسلها الخادم.</p>
            <Pager
              page={page}
              totalPages={Math.max(1, Math.ceil(query.data.total / EARNINGS_PAGE_SIZE))}
              onChange={setPage}
              busy={query.isFetching}
            />
          </>
        )}
      </PageBody>
    </>
  )
}
