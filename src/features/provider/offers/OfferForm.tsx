import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang } from '../../../shared/i18n/i18n'
import { offerStatusCopy } from '../providerLabels'
import type { PublicPost } from '../feed/feed.types'
import type { OfferEligibility } from './offers.types'
import { createOfferSchema } from './offer.schema'
import { offerBlockReason } from './offer.rules'
import { useSubmitProviderOffer } from './submit-offer.mutations'

export function OfferForm({ accountId, post, eligibility, now, refreshing, checkStatus }: {
  accountId: string; post: PublicPost; eligibility: OfferEligibility; now: number; refreshing: boolean; checkStatus: () => Promise<boolean>
}) {
  const { tr, t } = useLang()
  const { mutation, submitting } = useSubmitProviderOffer(accountId, post, eligibility)
  const [price, setPrice] = useState('')
  const [validation, setValidation] = useState('')
  const [needsCheck, setNeedsCheck] = useState(false)
  const locked = useRef(false)
  const cooldown = useRetryAfter(mutation.error)
  const blocked = offerBlockReason(post, eligibility, now)
  const status = mutation.error instanceof ApiError && mutation.error.details.kind === 'http' ? mutation.error.details.status : undefined
  const message = status === 403 ? tr('لا تملك صلاحية تقديم هذا العرض.', 'You do not have permission to submit this offer.')
    : status === 409 ? tr('تغيّر الطلب أو عرضك. راجع حالته الحالية.', 'The post or your offer changed. Review its current state.')
    : status === 429 ? tr('طلبات كثيرة. انتظر قليلًا ثم حاول مجددًا.', 'Too many requests. Please wait before trying again.')
    : status === 400 ? tr('راجع سعر العرض وحاول مجددًا.', 'Review your offer price and try again.')
    : tr('تعذّر تأكيد إرسال العرض. تحقّق من حالته قبل المحاولة مجددًا.', 'Submission could not be confirmed. Check its status before trying again.')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current || submitting || refreshing || cooldown.blocked || needsCheck) return
    const reason = offerBlockReason(post, eligibility)
    if (reason) { setValidation(reason); return }
    const parsed = createOfferSchema(post.maxPrice).safeParse({ offeredPrice: price.trim() })
    if (!parsed.success) { setValidation(parsed.error.issues[0]?.message || tr('أدخل سعرًا صالحًا.', 'Enter a valid offer price.')); return }
    setValidation('')
    locked.current = true
    try { await mutation.mutateAsync(parsed.data) }
    catch (error) {
      const code = error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
      setNeedsCheck(!code || ![400, 403, 409, 429].includes(code))
    } finally { locked.current = false }
  }

  return (
    <section aria-label={tr('تقديم عرض', 'Submit an offer')}>
      <h2>{tr('عرضك', 'Your offer')}</h2>
      {mutation.isSuccess && <p className="alert alert--success" role="status">{tr('تم إرسال العرض.', 'Offer submitted.')}</p>}
      {eligibility.existingOffer && (
        <p>{tr('عرضك الحالي:', 'Your current offer:')} <span dir="ltr">{eligibility.existingOffer.offeredPrice}</span> — {t(offerStatusCopy[eligibility.existingOffer.status])}.</p>
      )}
      {blocked && <p>{blocked}</p>}
      {mutation.isError && <p className="alert alert--error" role="alert">{message}</p>}
      {cooldown.blocked && <p className="alert alert--warning" role="status">{tr(`حاول مجددًا بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</p>}
      {needsCheck && <button type="button" disabled={refreshing || submitting || cooldown.blocked}
        onClick={() => { void checkStatus().then(ok => { if (ok) { setNeedsCheck(false); mutation.reset() } }) }}>{tr('التحقق من حالة العرض', 'Check submission status')}</button>}
      {!blocked && <form onSubmit={submit} aria-label={tr('سعر العرض', 'Offer price')}>
        <fieldset disabled={submitting || refreshing || cooldown.blocked || needsCheck}>
          <legend>{tr('سعر ثابت', 'Fixed price')}</legend>
          <label htmlFor="offer-price">{tr('سعر العرض', 'Offer price')}</label>{' '}
          <input id="offer-price" name="offeredPrice" inputMode="decimal" dir="ltr" required value={price}
            aria-describedby="offer-budget" aria-invalid={Boolean(validation)} onChange={event => { setPrice(event.target.value); setValidation('') }} />
          <p id="offer-budget">{tr(
            `أدخل سعرًا أكبر من 0 لا يتجاوز ${post.maxPrice}، بمنزلتين عشريتين كحد أقصى.`,
            `Enter a positive price up to ${post.maxPrice}, with at most two decimal places.`,
          )}</p>
          <button type="submit">{submitting ? tr('جارٍ الإرسال…', 'Submitting…') : tr('إرسال العرض', 'Submit offer')}</button>
        </fieldset>
        {validation && <p className="alert alert--error" role="alert">{validation}</p>}
      </form>}
    </section>
  )
}
