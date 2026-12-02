import { useState } from 'react'
import { canPerformJobAction, onTheWayCancellationSplit } from '../jobs.rules'
import type { ActiveJob } from '../jobs.types'

interface Props {
  job: ActiveJob
  isSubmitting: boolean
  onDepart: () => void
}

// Unstyled placeholder until the UI/UX designs are ready.
export function DepartAction({ job, isSubmitting, onDepart }: Props) {
  const [confirming, setConfirming] = useState(false)
  if (!canPerformJobAction(job, 'depart')) return null

  const split = onTheWayCancellationSplit(job.offeredPrice)

  if (!confirming) {
    return (
      <button type="button" disabled={isSubmitting} onClick={() => setConfirming(true)}>
        Left my place
      </button>
    )
  }

  return (
    <div role="group" aria-labelledby="depart-confirm-title">
      <p id="depart-confirm-title"><strong>Confirm you have left for this job</strong></p>
      <ul>
        <li>The client will see that you are on the way.</li>
        <li>
          If the client cancels after this, the held payment of {job.offeredPrice} is split 50/50:
          you receive <strong>{split.providerPayout}</strong> and the client gets {split.clientRefund} back.
        </li>
        <li>Right now, before you leave, a client cancellation refunds the client in full.</li>
        <li>Only confirm when you have really left. The time is recorded and the admin reviews early departures.</li>
      </ul>
      <button type="button" disabled={isSubmitting} onClick={onDepart}>
        {isSubmitting ? 'Saving…' : 'Yes, I have left'}
      </button>{' '}
      <button type="button" disabled={isSubmitting} onClick={() => setConfirming(false)}>Not yet</button>
    </div>
  )
}
