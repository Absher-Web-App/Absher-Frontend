import { useState } from 'react'
import { canPerformJobAction } from '../jobs.rules'
import type { ActiveJob } from '../jobs.types'

interface Props {
  job: ActiveJob
  isSubmitting: boolean
  onStart: () => void
}

// Unstyled placeholder until the UI/UX designs are ready.
export function StartAction({ job, isSubmitting, onStart }: Props) {
  const [confirming, setConfirming] = useState(false)
  if (!canPerformJobAction(job, 'start')) return null

  if (!confirming) {
    return (
      <button type="button" disabled={isSubmitting} onClick={() => setConfirming(true)}>
        Start job
      </button>
    )
  }

  return (
    <div role="group" aria-labelledby="start-confirm-title">
      <p id="start-confirm-title"><strong>Confirm you are starting the work</strong></p>
      <ul>
        <li>The client will see that the job is in progress.</li>
        <li>After this, the client can no longer cancel the job.</li>
        <li>The held payment of {job.offeredPrice} is released to you when the client marks the job as done.</li>
        <li>Only confirm when you have arrived and are beginning the work. The start time is recorded.</li>
      </ul>
      <button type="button" disabled={isSubmitting} onClick={onStart}>
        {isSubmitting ? 'Saving…' : 'Yes, start the job'}
      </button>{' '}
      <button type="button" disabled={isSubmitting} onClick={() => setConfirming(false)}>Not yet</button>
    </div>
  )
}
