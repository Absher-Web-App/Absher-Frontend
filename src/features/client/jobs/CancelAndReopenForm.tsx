import { useState } from 'react'
import type { FormEvent } from 'react'
import { getCancellationPolicy, isExpiredAsap, validateCancellation } from './jobs.cancel.rules.ts'
import type { CancelAndReopenInput, JobLifecyclePost } from './jobs.types.ts'

interface CancelAndReopenFormProps {
  post: JobLifecyclePost
  heldAmount?: number
  isPending: boolean
  onSubmit: (post: JobLifecyclePost, input: CancelAndReopenInput, expiredAsap: boolean) => void
}

export function CancelAndReopenForm({ post, heldAmount = post.acceptedAmount ?? undefined, isPending, onSubmit }: CancelAndReopenFormProps) {
  const [reason, setReason] = useState('')
  const [newExpiresAt, setNewExpiresAt] = useState('')
  const [error, setError] = useState<string>()
  const policy = getCancellationPolicy(post)
  const expiredAsap = isExpiredAsap(post)

  if (!policy) return null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let input: CancelAndReopenInput
    try {
      input = validateCancellation(post, { reason, newExpiresAt })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check the cancellation details.')
      return
    }

    setError(undefined)
    onSubmit(post, input, expiredAsap)
  }

  return (
    <form onSubmit={submit} aria-label="Cancel and reopen">
      <fieldset disabled={isPending}>
        <legend>Cancel and reopen</legend>
        <p>
          {policy === 'fullRefund'
            ? 'Refund preview shows 100% to you.'
            : 'Refund preview shows 50% to you and 50% to the provider.'}
        </p>
        {heldAmount != null && <p>
          Held amount {heldAmount.toFixed(2)}. Estimated refund {(heldAmount * (policy === 'fullRefund' ? 1 : 0.5)).toFixed(2)}.
          {policy === 'splitHalf' && <> Estimated provider share {(heldAmount * 0.5).toFixed(2)}.</>}
        </p>}
        <p>Settlement is queued after cancellation. Final amounts and rounding are confirmed in payment history.</p>
        <label>
          Cancellation reason{' '}
          <textarea required value={reason} onChange={(event) => setReason(event.target.value)} />
        </label>
        {expiredAsap && (
          <div>
            <label>
              New expiry (optional){' '}
              <input type="datetime-local" value={newExpiresAt}
                onChange={(event) => setNewExpiresAt(event.target.value)} />
            </label>
            <p>Choose a future expiry to reopen this ASAP post. Leave it blank to close the post.</p>
          </div>
        )}
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button type="submit">
          {expiredAsap && !newExpiresAt ? 'Cancel and close post' : 'Cancel and reopen post'}
        </button>
      </fieldset>
      {isPending && <p className="alert alert--loading" role="status">Submitting cancellation…</p>}
    </form>
  )
}
