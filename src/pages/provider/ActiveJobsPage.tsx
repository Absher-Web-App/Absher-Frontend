import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { useActiveJobs } from '../../features/provider/jobs/jobs.queries'
import { jobStageInfo } from '../../features/provider/jobs/jobs.rules'
import { myOffersSource } from '../../features/provider/providerSources'
import { ProviderDevTools } from '../../features/provider/ProviderDevTools'

// Unstyled placeholder until the UI/UX designs are ready.
export function ActiveJobsPage() {
  const session = useSession()
  const query = useActiveJobs(myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  return (
    <section>
      <p><Link to="/provider">← Dashboard</Link></p>
      <h1>Active jobs</h1>
      <ProviderDevTools />

      {!isProvider ? (
        <p role="alert">Sign in as a provider to see your active jobs.</p>
      ) : query.isPending ? (
        <p role="status">Loading your active jobs…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>{describeLoadError(query.error, 'active jobs')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
        </div>
      ) : (
        <>
          {query.data.truncated && (
            <p role="alert">Only your {query.data.scannedOffers} most recent offers were checked. Older active jobs may be missing.</p>
          )}
          {query.data.jobs.length === 0 ? (
            <p>You have no active jobs. When a client chooses your offer, the job appears here.</p>
          ) : (
            <ul>
              {query.data.jobs.map(job => {
                const stage = jobStageInfo[job.post.status]
                return (
                  <li key={job.post.id}>
                    <strong>{job.post.category.nameEn}</strong> — {job.post.city}, {job.post.area} — {job.offeredPrice}{' '}
                    — step {stage.step}/3: <strong>{stage.label}</strong>{' '}
                    <Link to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>Open job</Link>
                  </li>
                )
              })}
            </ul>
          )}
          <p>
            <small>
              Checked {query.data.scannedOffers} of {query.data.totalOffers} offers.
              {query.isFetching ? ' Refreshing…' : ''}
            </small>{' '}
            <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>Refresh</button>
          </p>
        </>
      )}
    </section>
  )
}
