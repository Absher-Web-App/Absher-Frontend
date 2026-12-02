import { canSeeClientContact } from '../../offers/my-offers.api'
import { telHref } from '../contact-links'
import type { ActiveJob } from '../jobs.types'

// Unstyled placeholder until the UI/UX designs are ready.
export function ClientContactCard({ job }: { job: ActiveJob }) {
  // ActiveJob already implies this; checked again so the card can never leak by reuse.
  const contact = canSeeClientContact('accepted', job.post.status) ? job.clientContact : null

  if (!contact) {
    return <p>The client's contact details are not available. Refresh, or check the job status.</p>
  }

  const call = contact.phone ? telHref(contact.phone) : null
  return (
    <div>
      <p>
        Phone: {contact.phone ?? 'Not provided'}{' '}
        {call && <a href={call}>Call client</a>}
      </p>
      <p>Address: {contact.exactAddress ?? 'Not provided'}</p>
      <p><small>Shown only while this job is active. It is removed when the job is cancelled or completed, and when you sign out.</small></p>
    </div>
  )
}
