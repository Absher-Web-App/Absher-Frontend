import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { getCancellationPolicy, isExpiredAsap, validateCancellation } from './jobs.cancel.rules.ts'
import type { CancelAndReopenInput, JobLifecyclePost } from './jobs.types.ts'

interface CancelAndReopenFormProps {
  post: JobLifecyclePost
  isPending: boolean
  onSubmit: (post: JobLifecyclePost, input: CancelAndReopenInput, expiredAsap: boolean) => void
  /** "تراجع": closes the popup the form sits in. */
  onBack?: () => void
}

export function CancelAndReopenForm({ post, isPending, onSubmit, onBack }: CancelAndReopenFormProps) {
  const { tr } = useLang()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string>()
  const policy = getCancellationPolicy(post)
  const expiredAsap = isExpiredAsap(post)

  if (!policy) return null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let input: CancelAndReopenInput
    try {
      // No new expiry is asked for: an expired ASAP post is simply closed.
      input = validateCancellation(post, { reason })
    } catch (error) {
      setError(error instanceof Error ? error.message : tr('راجع بيانات الإلغاء.', 'Check the cancellation details.'))
      return
    }

    setError(undefined)
    onSubmit(post, input, expiredAsap)
  }


  return (
    <form className="job-form job-form--cancel" onSubmit={submit} aria-label={tr('الإلغاء وإعادة الفتح', 'Cancel and reopen')}>
      <fieldset disabled={isPending}>
        <label className="job-form-field">
          <span>{tr('سبب الإلغاء :', 'Cancellation reason:')}</span>
          <textarea required rows={2} value={reason} placeholder={tr('اكتب السبب…', 'Write the reason…')}
            onChange={(event) => setReason(event.target.value)} />
        </label>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <div className="job-form-buttons">
          {onBack && <button type="button" className="job-form-back" onClick={onBack}>{tr('تراجع', 'Go back')}</button>}
          <button type="submit" className="job-form-submit job-form-submit--danger">{tr('إلغاء', 'Cancel request')}</button>
        </div>
      </fieldset>
      {isPending && <p className="alert alert--loading" role="status">{tr('جارٍ إرسال الإلغاء…', 'Submitting cancellation…')}</p>}
    </form>
  )
}
