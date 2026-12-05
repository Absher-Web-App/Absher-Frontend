import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { StarIcon } from '../../landing/components/LandingIcons'
import type { JobLifecyclePost } from '../jobs/jobs.types.ts'
import { PRIVATE_NOTE_MAX_LENGTH, validateReview } from './reviews.schema.ts'
import type { CompleteAndRateInput } from './reviews.types.ts'

interface CompleteAndRateFormProps {
  post: JobLifecyclePost
  isPending: boolean
  onSubmit: (post: JobLifecyclePost, input: CompleteAndRateInput) => void | Promise<boolean>
}

export function CompleteAndRateForm({ post, isPending, onSubmit }: CompleteAndRateFormProps) {
  const { locale, tr } = useLang()
  const [rating, setRating] = useState('')
  const [privateNote, setPrivateNote] = useState('')
  const [error, setError] = useState<string>()
  const noteLimit = PRIVATE_NOTE_MAX_LENGTH.toLocaleString(locale)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isPending) return
    let input: CompleteAndRateInput
    try {
      input = validateReview({ rating: Number(rating), privateNote })
    } catch (error) {
      setError(error instanceof Error ? error.message : tr('راجع التقييم والملاحظة الخاصة.', 'Check your rating and private note.'))
      return
    }

    setError(undefined)
    const saved = await onSubmit(post, input)
    if (saved !== false) setPrivateNote('')
  }

  const stars = Number(rating)
  const ratingWords = [tr('سيئ', 'Poor'), tr('مقبول', 'Fair'), tr('جيد', 'Good'), tr('جيد جدًا', 'Very good'), tr('ممتاز', 'Excellent')]

  return (
    <form className="job-form job-form--complete" onSubmit={submit} aria-label={tr('الإنهاء والتقييم', 'Complete and rate')}>
      <fieldset disabled={isPending}>
        <legend>{tr('الإنهاء والتقييم', 'Complete and rate')}</legend>
        <p className="job-form-hint">{tr('إنهاء المهمة يطلب تحويل المبلغ المحجوز إلى المزوّد.', 'Completing the job requests release of the held payment.')}</p>
        <fieldset className="job-rating">
          <legend>{tr('التقييم العام', 'Public rating')}</legend>
          <div className="job-rating-stars">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className={value <= stars ? 'is-on' : undefined}>
                <input type="radio" name="rating" value={value} required aria-label={tr(`${value} من 5`, `${value} of 5`)} checked={rating === String(value)}
                  onChange={(event) => setRating(event.target.value)} />
                <StarIcon filled size={30} />
              </label>
            ))}
            <output className="job-rating-word" aria-live="polite">{stars ? `${ratingWords[stars - 1]} · ${stars}/5` : tr('اختر تقييمًا', 'Choose a rating')}</output>
          </div>
        </fieldset>
        <label className="job-form-field">
          <span>{tr('ملاحظة خاصة (اختيارية)', 'Private note (optional)')}</span>
          <textarea name="privateNote" rows={3} maxLength={PRIVATE_NOTE_MAX_LENGTH} value={privateNote}
            placeholder={tr('لا يراها إلا مشرفو المنصة', 'Only platform admins can see this')}
            onChange={(event) => setPrivateNote(event.target.value)} />
          <small className="job-form-count" dir="ltr">{privateNote.length.toLocaleString(locale)} / {noteLimit}</small>
        </label>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button type="submit" className="job-form-submit">{tr('إنهاء المهمة وإرسال التقييم', 'Complete job and submit rating')}</button>
      </fieldset>
    </form>
  )
}
