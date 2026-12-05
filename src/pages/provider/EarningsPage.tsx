import { useState } from 'react'
import { useSession } from '../../app/providers/session'
import { EarningsTotalsView } from '../../features/provider/earnings/components/EarningsTotalsView'
import { EARNINGS_PAGE_SIZE, useEarnings } from '../../features/provider/earnings/earnings.queries'
import { formatAmount, getEarningInfo } from '../../features/provider/earnings/earnings.rules'
import { earningViewCopy, formatDateTime, loadErrorMessage } from '../../features/provider/providerLabels'
import { earningsSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { useLang, type Text } from '../../shared/i18n/i18n'
import { Badge, EmptyState, PageBody, PageHero, Pager, RefreshButton, SectionHead, WalletIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

const columns: Text[] = [
  { ar: 'العمل', en: 'Job' },
  { ar: 'الحالة', en: 'Status' },
  { ar: 'المبلغ المحجوز', en: 'Held amount' },
  { ar: 'رسوم المنصة', en: 'Platform fee' },
  { ar: 'مستحقاتك', en: 'Your payout' },
  { ar: 'المسترد للعميل', en: 'Refunded to client' },
  { ar: 'تاريخ الحجز', en: 'Held on' },
  { ar: 'تاريخ التسوية', en: 'Settled on' },
]

export function EarningsPage() {
  const session = useSession()
  const { tr, t } = useLang()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const [page, setPage] = useState(1)
  const query = useEarnings({ page, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={tr('الأرباح', 'Earnings')}
        subtitle={tr('ما حُوّل لك، وما زال محجوزًا لأعمال جارية، وتفاصيل كل عملية بعد رسوم المنصة.', 'What has been paid to you, what is still held for active jobs, and each payment after platform fees.')}
        back={{ to: '/provider', label: tr('لوحتي', 'Dashboard') }}
      />

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">{tr('سجّل الدخول كمزوّد خدمة لعرض أرباحك.', 'Sign in as a service provider to view your earnings.')}</p>
        ) : query.isPending ? (
          <ContentSkeleton label={tr('جارٍ تحميل أرباحك…', 'Loading your earnings…')} />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, { ar: 'أرباحك', en: 'your earnings' })}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
          </EmptyState>
        ) : query.data.total === 0 ? (
          <EmptyState icon={<WalletIcon />} title={tr('لا توجد مدفوعات بعد.', 'No payments yet.')}>
            <p>{tr('يُحجز المبلغ عندما يقبل العميل أحد عروضك، ويظهر هنا تلقائيًا.', 'The amount is held when a client accepts one of your offers, and appears here automatically.')}</p>
          </EmptyState>
        ) : (
          <>
            <EarningsTotalsView page={query.data} />
            <SectionHead
              title={tr('سجل العمليات', 'Payment history')}
              action={<RefreshButton busy={query.isFetching} label={tr('تحديث', 'Refresh')} onClick={() => void query.refetch()} />}
            />
            <div className="app-table-card">
              <div className="app-table-scroll">
                <table className="app-table">
                  <thead>
                    <tr>
                      {columns.map(column => <th key={column.en} scope="col">{t(column)}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.items.map(entry => {
                      const info = getEarningInfo(entry)
                      const view = earningViewCopy[info.view]
                      const money = (amount: number) => formatAmount(amount, query.data.currency)
                      return (
                        <tr key={entry.id}>
                          <td data-label={t(columns[0])}><span className="app-ref" title={entry.postId}>{entry.postId}</span></td>
                          <td data-label={t(columns[1])}><Badge tone={view.tone}>{t(view.label)}</Badge><small>{t(view.description)}</small></td>
                          <td data-label={t(columns[2])}><span className="app-amount" dir="ltr">{money(entry.totalAmount)}</span></td>
                          <td data-label={t(columns[3])}>{info.payout === null ? '—' : <span dir="ltr">{money(entry.platformFeeAmount)}</span>}</td>
                          <td data-label={t(columns[4])}>
                            {info.payout === null ? <em className="app-muted">{tr('لم تتم التسوية بعد', 'Not settled yet')}</em> : <span className="app-amount" data-tone="lime" dir="ltr">{money(info.payout)}</span>}
                          </td>
                          <td data-label={t(columns[5])}>{info.payout === null ? '—' : <span dir="ltr">{money(entry.clientRefundAmount)}</span>}</td>
                          <td data-label={t(columns[6])}>{formatDateTime(entry.heldAt)}</td>
                          <td data-label={t(columns[7])}>{formatDateTime(entry.settledAt)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="app-table-note">{tr('المبالغ كما سوّاها الخادم تمامًا، ولا تظهر العملة إلا إذا أرسلها الخادم.', 'Amounts are exactly as settled by the server. The currency shows only if the server sends it.')}</p>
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
