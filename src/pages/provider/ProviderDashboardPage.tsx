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

// Unstyled shell until the UI/UX designs are ready. Each section loads and
// fails on its own, so one broken request never blanks the whole dashboard.

function OffersOverview() {
  const query = useMyOffers({ page: 1, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)

  if (query.isPending) return <ContentSkeleton label="Loading your offers…" rows={2} />
  if (query.isError) {
    return (
      <div role="alert">
        <p>{describeLoadError(query.error, 'offers')}</p>
        <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
      </div>
    )
  }

  const summary = summarizeRecentOffers(query.data, query.dataUpdatedAt)
  if (summary.total === 0) {
    return <p>You have not submitted any offers yet. Browse open posts to make your first offer.</p>
  }

  return (
    <>
      <p>
        <strong>{summary.total}</strong> offers in total.{' '}
        {summary.hasMore ? `Your ${summary.recent.length} most recent:` : 'Of these:'}{' '}
        {summary.active} active, {summary.pending} waiting for a client, {summary.history} closed.
        {query.isFetching ? ' Refreshing…' : ''}
      </p>
      {summary.needsRefresh && (
        <p role="alert">
          Some offers changed since this loaded.{' '}
          <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>Refresh</button>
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
      <p><Link to="/provider/offers">View all offers</Link></p>
    </>
  )
}

const DASHBOARD_ACTIVE_JOBS = 3

function ActiveJobsPreview() {
  const query = useActiveJobs(myOffersSource)

  if (query.isPending) return <ContentSkeleton label="Loading your active jobs…" rows={2} />
  if (query.isError) {
    return (
      <div role="alert">
        <p>{describeLoadError(query.error, 'active jobs')}</p>
        <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
      </div>
    )
  }
  const { jobs } = query.data
  if (jobs.length === 0) return <p>No active jobs right now.</p>

  return (
    <>
      <p><strong>{jobs.length}</strong> active {jobs.length === 1 ? 'job' : 'jobs'}.</p>
      <ul>
        {jobs.slice(0, DASHBOARD_ACTIVE_JOBS).map(job => (
          <li key={job.post.id}>
            <Link to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>{job.post.category.nameEn}</Link>{' '}
            ({job.post.city}) — <strong>{jobStageInfo[job.post.status].label}</strong>
          </li>
        ))}
      </ul>
      <p><Link to="/provider/jobs">View all active jobs</Link></p>
    </>
  )
}

/** GET /v1/payments/earnings page 1, shared with the Earnings page cache. */
function EarningsOverview() {
  const query = useEarnings({ page: 1, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)
  if (query.isPending) return <ContentSkeleton label="Loading earnings…" rows={2} />
  if (query.isError) {
    return (
      <div role="alert">
        <p>{describeLoadError(query.error, 'earnings')}</p>
        <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
      </div>
    )
  }
  if (query.data.total === 0) return <p>No payments yet.</p>
  return (
    <>
      <EarningsTotalsView page={query.data} />
      <ul>
        {query.data.items.slice(0, 3).map(entry => {
          const info = getEarningInfo(entry)
          return (
            <li key={entry.id}>
              {entry.postId}: <strong>{info.label}</strong>
              {info.payout !== null && <> — your payout {formatAmount(info.payout, query.data.currency)}</>}
            </li>
          )
        })}
      </ul>
      <p><Link to="/provider/earnings">View all earnings</Link></p>
    </>
  )
}

export function ProviderDashboardPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  return (
    <section>
      <h1>Provider dashboard</h1>
      <nav aria-label="Provider sections">
        <ul>
          <li><Link to="/provider/offers">My offers</Link></li>
          <li><Link to="/provider/jobs">Active jobs</Link></li>
          <li><Link to="/provider/earnings">Earnings</Link></li>
        </ul>
      </nav>

      {!isProvider ? (
        <p role="alert">Sign in as a provider to see your dashboard.</p>
      ) : (
        <>
          <section aria-labelledby="dashboard-active-jobs">
            <h2 id="dashboard-active-jobs">Active jobs</h2>
            <ActiveJobsPreview />
          </section>
          <section aria-labelledby="dashboard-offers">
            <h2 id="dashboard-offers">My offers</h2>
            <OffersOverview />
          </section>
          <section aria-labelledby="dashboard-earnings">
            <h2 id="dashboard-earnings">Earnings</h2>
            <EarningsOverview />
          </section>
        </>
      )}
    </section>
  )
}
