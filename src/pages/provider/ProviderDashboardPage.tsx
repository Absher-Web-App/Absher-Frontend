import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import {
  DASHBOARD_RECENT_OFFERS,
  describeLoadError,
  summarizeRecentOffers,
} from '../../features/provider/dashboard/dashboard.summary'
import { useActiveJobs } from '../../features/provider/jobs/jobs.queries'
import { jobStageInfo } from '../../features/provider/jobs/jobs.rules'
import { useMyOffers } from '../../features/provider/offers/my-offers.queries'
import { getOfferStatusInfo } from '../../features/provider/offers/offer-status.rules'
import { EarningsTotalsView } from '../../features/provider/earnings/components/EarningsTotalsView'
import { EARNINGS_PAGE_SIZE, useEarnings } from '../../features/provider/earnings/earnings.queries'
import { formatAmount, getEarningInfo } from '../../features/provider/earnings/earnings.rules'
import { earningsSource, myOffersSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

// Each section loads and fails on its own, so one broken request never blanks the whole dashboard.

function OffersOverview() {
  const query = useMyOffers({ page: 1, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)

  if (query.isPending) return <ContentSkeleton label="جارٍ تحميل عروضك…" rows={2} />
  if (query.isError) {
    return (
      <div className="alert alert--error" role="alert">
        <p>{describeLoadError(query.error, 'offers')}</p>
        <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
      </div>
    )
  }

  const summary = summarizeRecentOffers(query.data, query.dataUpdatedAt)
  if (summary.total === 0) {
    return <p>لم تقدّم أي عروض بعد. <Link to="/provider/posts">تصفّح الطلبات المفتوحة</Link> لتقديم عرضك الأول.</p>
  }

  return (
    <>
      <p>
        إجمالي العروض: <strong>{summary.total}</strong>.{' '}
        {summary.hasMore ? `آخر ${summary.recent.length} عروض:` : 'منها:'}{' '}
        {summary.active} نشطة، {summary.pending} بانتظار العميل، {summary.history} مغلقة.
        {query.isFetching ? ' جارٍ التحديث…' : ''}
      </p>
      {summary.needsRefresh && (
        <p className="alert alert--warning" role="alert">
          تغيّرت بعض العروض منذ التحميل.{' '}
          <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>تحديث</button>
        </p>
      )}
      <ul>
        {summary.recent.map(offer => {
          const info = getOfferStatusInfo(offer, query.dataUpdatedAt)
          return (
            <li key={offer.id}>
              {offer.post.category.nameEn} ({offer.post.city}) — {offer.offeredPrice} — <strong>{info.label}</strong>
            </li>
          )
        })}
      </ul>
      <p><Link to="/provider/offers">عرض كل العروض ←</Link></p>
    </>
  )
}

const DASHBOARD_ACTIVE_JOBS = 3

function ActiveJobsPreview() {
  const query = useActiveJobs(myOffersSource)

  if (query.isPending) return <ContentSkeleton label="جارٍ تحميل أعمالك الجارية…" rows={2} />
  if (query.isError) {
    return (
      <div className="alert alert--error" role="alert">
        <p>{describeLoadError(query.error, 'active jobs')}</p>
        <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
      </div>
    )
  }
  const { jobs } = query.data
  if (jobs.length === 0) return <p>لا توجد أعمال جارية حاليًا.</p>

  return (
    <>
      <p>الأعمال الجارية: <strong>{jobs.length}</strong></p>
      <ul>
        {jobs.slice(0, DASHBOARD_ACTIVE_JOBS).map(job => (
          <li key={job.post.id}>
            <Link to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>{job.post.category.nameEn}</Link>{' '}
            ({job.post.city}) — <strong>{jobStageInfo[job.post.status].label}</strong>
          </li>
        ))}
      </ul>
      <p><Link to="/provider/jobs">عرض كل الأعمال ←</Link></p>
    </>
  )
}

/** GET /v1/payments/earnings page 1, shared with the Earnings page cache. */
function EarningsOverview() {
  const query = useEarnings({ page: 1, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)
  if (query.isPending) return <ContentSkeleton label="جارٍ تحميل الأرباح…" rows={2} />
  if (query.isError) {
    return (
      <div className="alert alert--error" role="alert">
        <p>{describeLoadError(query.error, 'earnings')}</p>
        <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
      </div>
    )
  }
  if (query.data.total === 0) return <p>لا توجد مدفوعات بعد.</p>
  return (
    <>
      <EarningsTotalsView page={query.data} />
      <ul>
        {query.data.items.slice(0, 3).map(entry => {
          const info = getEarningInfo(entry)
          return (
            <li key={entry.id}>
              {entry.postId}: <strong>{info.label}</strong>
              {info.payout !== null && <> — مستحقاتك {formatAmount(info.payout, query.data.currency)}</>}
            </li>
          )
        })}
      </ul>
      <p><Link to="/provider/earnings">عرض كل الأرباح ←</Link></p>
    </>
  )
}

export function ProviderDashboardPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  return (
    <section>
      <h1>لوحة المزوّد</h1>
      <nav aria-label="أقسام المزوّد">
        <ul>
          <li><Link to="/provider/posts">الطلبات المفتوحة</Link></li>
          <li><Link to="/provider/offers">عروضي</Link></li>
          <li><Link to="/provider/jobs">أعمالي</Link></li>
          <li><Link to="/provider/earnings">الأرباح</Link></li>
        </ul>
      </nav>

      {!isProvider ? (
        <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض لوحتك.</p>
      ) : (
        <>
          <section aria-labelledby="dashboard-active-jobs">
            <h2 id="dashboard-active-jobs">الأعمال الجارية</h2>
            <ActiveJobsPreview />
          </section>
          <section aria-labelledby="dashboard-offers">
            <h2 id="dashboard-offers">عروضي</h2>
            <OffersOverview />
          </section>
          <section aria-labelledby="dashboard-earnings">
            <h2 id="dashboard-earnings">الأرباح</h2>
            <EarningsOverview />
          </section>
        </>
      )}
    </section>
  )
}
