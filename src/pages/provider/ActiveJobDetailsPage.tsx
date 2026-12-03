import { Link, useParams } from 'react-router'
import { useSession } from '../../app/providers/session'
import { ChatPostLink } from '../../features/chat/components/ChatLinks'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { ClientContactCard } from '../../features/provider/jobs/components/ClientContactCard'
import { DepartAction } from '../../features/provider/jobs/components/DepartAction'
import { StartAction } from '../../features/provider/jobs/components/StartAction'
import { useJobAction } from '../../features/provider/jobs/job-actions.mutations'
import { useActiveJob } from '../../features/provider/jobs/jobs.queries'
import { jobStageInfo } from '../../features/provider/jobs/jobs.rules'
import { jobActionSource, myOffersSource } from '../../features/provider/providerSources'

// Unstyled placeholder until the UI/UX designs are ready.
export function ActiveJobDetailsPage() {
  const { postId = '' } = useParams()
  const session = useSession()
  const query = useActiveJob(postId, myOffersSource)
  // Page-level, so a conflict message survives the job disappearing after refetch.
  const action = useJobAction(jobActionSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const job = query.data

  const actionFeedback = (
    <>
      {action.error && <p role="alert">{action.error.message}</p>}
      {action.lastSuccess?.action === 'depart' && job?.post.status === 'on_the_way' && (
        <p role="status">You are marked as on the way.</p>
      )}
      {action.lastSuccess?.action === 'start' && job?.post.status === 'in_progress' && (
        <p role="status">The job has started. The client can no longer cancel it.</p>
      )}
    </>
  )

  return (
    <section>
      <p><Link to="/provider/jobs">← Active jobs</Link></p>
      {isProvider && <ChatPostLink postId={postId} />}

      {!isProvider ? (
        <p role="alert">Sign in as a provider to see this job.</p>
      ) : query.isPending ? (
        <p role="status">Loading the job…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>{describeLoadError(query.error, 'job')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
        </div>
      ) : !job ? (
        // Same message for "never yours", "cancelled" and "completed": no private data, no oracle.
        <div>
          {actionFeedback}
          <h1>Job unavailable</h1>
          <p role="alert">This job is not active. The client may have cancelled or completed it.</p>
          <p><Link to="/provider/offers">See your offers</Link></p>
        </div>
      ) : (
        <>
          <h1>{job.post.category.nameEn}</h1>
          <p>{job.post.description}</p>
          <dl>
            <dt>Stage</dt>
            <dd>Step {jobStageInfo[job.post.status].step}/3: <strong>{jobStageInfo[job.post.status].label}</strong></dd>
            <dd>{jobStageInfo[job.post.status].description}</dd>
            <dt>Next step</dt>
            <dd>{jobStageInfo[job.post.status].nextStep}</dd>
            <dt>Your price</dt>
            <dd>{job.offeredPrice} (client maximum {job.post.maxPrice})</dd>
            <dt>When</dt>
            <dd>{job.post.timingType === 'scheduled' ? `Scheduled for ${job.post.scheduledAt}` : 'As soon as possible'}</dd>
            <dt>Area</dt>
            <dd>{job.post.city}, {job.post.area}</dd>
          </dl>

          <h2>Client contact</h2>
          {query.isFetching ? <p role="status">Checking contact access…</p> : <ClientContactCard job={job} />}

          <h2>Actions</h2>
          {actionFeedback}
          <DepartAction
            job={job}
            isSubmitting={action.isSubmitting || query.isFetching}
            onDepart={() => action.submit({ job, action: 'depart' })}
          />
          <StartAction
            job={job}
            isSubmitting={action.isSubmitting || query.isFetching}
            onStart={() => action.submit({ job, action: 'start' })}
          />
          {job.post.status === 'in_progress' && <p>No more steps for you. The client completes and rates the job.</p>}
          <p>
            <button type="button" disabled={query.isFetching || action.isSubmitting} onClick={() => { void query.refetch() }}>Refresh</button>
            {query.isFetching ? ' Refreshing…' : ''}
          </p>
        </>
      )}
    </section>
  )
}
