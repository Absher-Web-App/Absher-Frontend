import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { getAssignedProviderPhone } from './jobs.contact.ts'
import { getClientJobActions, getJobStatusLabel } from './jobs.rules.ts'
import type { ClientJobAction, JobLifecyclePost } from './jobs.types.ts'

const actionLabels: Record<ClientJobAction, string> = {
  manageOffers: 'Accept or decline pending offers',
  cancelPost: 'Cancel post permanently',
  cancelAndReopen: 'Cancel and reopen',
  completeAndRate: 'Complete and rate',
}

export function JobLifecyclePanel({ post, cancelAndReopenForm, completeAndRateForm }: {
  post: JobLifecyclePost
  cancelAndReopenForm?: ReactNode
  completeAndRateForm?: ReactNode
}) {
  const actions = getClientJobActions(post)
  const actionForms: Partial<Record<ClientJobAction, ReactNode>> = {
    cancelAndReopen: cancelAndReopenForm,
    completeAndRate: completeAndRateForm,
  }
  const phone = getAssignedProviderPhone(post)
  const timeline = [
    { label: 'Provider assigned', at: post.assignedAt },
    { label: 'Provider departed', at: post.departedAt },
    { label: 'Work started', at: post.startedAt },
    { label: 'Job completed', at: post.completedAt },
  ].flatMap(({ label, at }) => at ? [{ label, at }] : [])

  return (
    <section>
      <h2>Job lifecycle</h2>
      <p aria-live="polite">{getJobStatusLabel(post)}</p>
      <p>{post.status === 'open' ? (post.isExpired ? 'This request has expired. It cannot receive or accept new offers.' : post.offersCount ? 'Compare offers and choose a provider when you are ready.' : 'Waiting for providers to send offers.')
        : post.status === 'assigned' ? 'Waiting for the provider to depart. Contact details are available while the job is active.'
        : post.status === 'on_the_way' ? 'Your provider is on the way. Cancellation now follows the 50/50 policy.'
        : post.status === 'in_progress' ? 'Work has started. Complete and rate the job when the service is delivered.'
        : post.status === 'completed' ? 'Job completed. Check payment history for the release status.' : 'This request is closed. You can create a new post.'}</p>
      {phone && <p>Assigned provider phone {phone}</p>}

      {timeline.length > 0 && (
        <ol aria-label="Job timeline">
          {timeline.map(({ label, at }) => (
            <li key={label}>
              {label}{' · '}
              <time dateTime={at}>{new Date(at).toLocaleString()}</time>
            </li>
          ))}
        </ol>
      )}

      {actions.length > 0 ? (
        <>
          <h3>Available client actions</h3>
          <ul>
            {actions.map((action) => (
              <li key={action}>
                {actionForms[action] ?? (action === 'cancelPost'
                  ? <Link to="/client/posts">Cancel post from My Posts</Link>
                  : actionLabels[action])}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Read-only history.</p>
      )}
      {post.status === 'in_progress' && <p>Cancellation is locked after work starts.</p>}
    </section>
  )
}
