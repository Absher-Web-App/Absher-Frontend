import { useState } from 'react'
import type { FormEvent } from 'react'
import type { JobLifecyclePost } from '../jobs/jobs.types.ts'
import { validateReview } from './reviews.schema.ts'
import type { CompleteAndRateInput } from './reviews.types.ts'

interface CompleteAndRateFormProps {
  post: JobLifecyclePost
  isPending: boolean
  onSubmit: (post: JobLifecyclePost, input: CompleteAndRateInput) => void
}

export function CompleteAndRateForm({ post, isPending, onSubmit }: CompleteAndRateFormProps) {
  const [rating, setRating] = useState('')
  const [privateNote, setPrivateNote] = useState('')
  const [error, setError] = useState<string>()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let input: CompleteAndRateInput
    try {
      input = validateReview({ rating: Number(rating), privateNote })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Check the rating.')
      return
    }

    setError(undefined)
    onSubmit(post, input)
    setPrivateNote('')
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={isPending}>
        <legend>Complete and rate</legend>
        <label>
          Public rating{' '}
          <select required value={rating} onChange={(event) => setRating(event.target.value)}>
            <option value="">Choose a rating</option>
            {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
          </select>
        </label>
        <div>
          <label>
            Private note (optional, visible only to platform admins){' '}
            <textarea value={privateNote} onChange={(event) => setPrivateNote(event.target.value)} />
          </label>
        </div>
        <p>Completing the job requests release of the held payment.</p>
        {error && <p role="alert">{error}</p>}
        <button type="submit">Complete job and submit rating</button>
      </fieldset>
    </form>
  )
}
