import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { getCancellationPolicy, isExpiredAsap, validateCancellation } from './jobs.cancel.rules.ts'
import type { CancelAndReopenInput, JobLifecyclePost } from './jobs.types.ts'

interface CancelAndReopenFormProps {
  post: JobLifecyclePost
  heldAmount?: number
  isPending: boolean
  onSubmit: (post: JobLifecyclePost, input: CancelAndReopenInput, expiredAsap: boolean) => void
}

export function CancelAndReopenForm({ post, heldAmount = post.acceptedAmount ?? undefined, isPending, onSubmit }: CancelAndReopenFormProps) {
  const { tr } = useLang()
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
      setError(error instanceof Error ? error.message : tr('راجع بيانات الإلغاء.', 'Check the cancellation details.'))
      return
    }

    setError(undefined)
    onSubmit(post, input, expiredAsap)
  }

  const held = heldAmount?.toFixed(2)
  const refund = heldAmount == null ? undefined : (heldAmount * (policy === 'fullRefund' ? 1 : 0.5)).toFixed(2)
  const providerShare = heldAmount == null ? undefined : (heldAmount * 0.5).toFixed(2)

  return (
    <form className="job-form job-form--cancel" onSubmit={submit} aria-label={tr('الإلغاء وإعادة الفتح', 'Cancel and reopen')}>
      <fieldset disabled={isPending}>
        <legend>{tr('الإلغاء وإعادة الفتح', 'Cancel and reopen')}</legend>
        <p className={`job-form-policy job-form-policy--${policy}`}>
          {policy === 'fullRefund'
            ? tr('يُسترد لك المبلغ بالكامل (100%).', 'Refund preview shows 100% to you.')
            : tr('يُسترد لك 50% من المبلغ، ويحصل المزوّد على 50%.', 'Refund preview shows 50% to you and 50% to the provider.')}
        </p>
        {heldAmount != null && (
          <dl className="job-form-amounts">
            <div><dt>{tr('المبلغ المحجوز', 'Held amount')}</dt><dd dir="ltr">{held}$</dd></div>
            <div><dt>{tr('المبلغ المسترد المتوقع', 'Estimated refund')}</dt><dd dir="ltr" className="is-refund">{refund}$</dd></div>
            {policy === 'splitHalf' && <div><dt>{tr('حصة المزوّد المتوقعة', 'Estimated provider share')}</dt><dd dir="ltr">{providerShare}$</dd></div>}
          </dl>
        )}
        <p className="job-form-hint">{tr('تُجدول التسوية بعد الإلغاء، وتظهر المبالغ النهائية وتقريبها في سجل الدفع.', 'Settlement is queued after cancellation. Final amounts and rounding are confirmed in payment history.')}</p>
        <label className="job-form-field">
          <span>{tr('سبب الإلغاء', 'Cancellation reason')}</span>
          <textarea required rows={3} value={reason} placeholder={tr('اكتب سبب الإلغاء…', 'Why are you cancelling?')}
            onChange={(event) => setReason(event.target.value)} />
        </label>
        {expiredAsap && (
          <label className="job-form-field">
            <span>{tr('موعد انتهاء جديد (اختياري)', 'New expiry (optional)')}</span>
            <input type="datetime-local" value={newExpiresAt} onChange={(event) => setNewExpiresAt(event.target.value)} />
            <small>{tr('اختر موعد انتهاء في المستقبل لإعادة فتح هذا الطلب الفوري، أو اتركه فارغًا لإغلاق الطلب.', 'Choose a future expiry to reopen this ASAP post. Leave it blank to close the post.')}</small>
          </label>
        )}
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button type="submit" className="job-form-submit job-form-submit--danger">
          {expiredAsap && !newExpiresAt ? tr('إلغاء الطلب وإغلاقه', 'Cancel and close post') : tr('إلغاء الطلب وإعادة فتحه', 'Cancel and reopen post')}
        </button>
      </fieldset>
      {isPending && <p className="alert alert--loading" role="status">{tr('جارٍ إرسال الإلغاء…', 'Submitting cancellation…')}</p>}
    </form>
  )
}
