import { useState } from 'react'
import type { FormEvent } from 'react'
import type { JobLifecyclePost } from '../jobs/jobs.types.ts'
import { PRIVATE_NOTE_MAX_LENGTH, validateReview } from './reviews.schema.ts'
import type { CompleteAndRateInput } from './reviews.types.ts'

interface CompleteAndRateFormProps {
  post: JobLifecyclePost
  isPending: boolean
  onSubmit: (post: JobLifecyclePost, input: CompleteAndRateInput) => void | Promise<boolean>
}

export function CompleteAndRateForm({ post, isPending, onSubmit }: CompleteAndRateFormProps) {
  const [rating, setRating] = useState('')
  const [privateNote, setPrivateNote] = useState('')
  const [error, setError] = useState<string>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isPending) return
    let input: CompleteAndRateInput
    try {
      input = validateReview({ rating: Number(rating), privateNote })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check your rating and private note.')
      return
    }

    setError(undefined)
    const saved = await onSubmit(post, input)
    if (saved !== false) setPrivateNote('')
  }

  return (
    <form onSubmit={submit} aria-label="Complete and rate">
      <fieldset disabled={isPending}>
        <legend>Complete and rate</legend>
        <label>
          Public rating{' '}
          <select name="rating" required value={rating} onChange={(event) => setRating(event.target.value)}>
            <option value="">Choose a rating</option>
            {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
          </select>
        </label>
        <div>
          <label>
            Private note (optional, visible only to platform admins, up to {PRIVATE_NOTE_MAX_LENGTH.toLocaleString('en-US')} characters){' '}
            <textarea name="privateNote" value={privateNote} onChange={(event) => setPrivateNote(event.target.value)} />
          </label>
        </div>
        <p>Completing the job requests release of the held payment.</p>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button type="submit">Complete job and submit rating</button>
      </fieldset>
    </form>
  )
}
