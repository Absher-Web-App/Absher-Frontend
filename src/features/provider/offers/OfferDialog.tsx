import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang } from '../../../shared/i18n/i18n'
import { Skeleton } from '../../../shared/ui/Skeleton'
import { requestLocation } from '../../client/home/requestFilters'
import { ProviderQueryError } from '../components/ProviderQueryError'
import type { PublicPost } from '../feed/feed.types'
import { useProviderAccountId } from '../useProviderAccountId'
import { createOfferSchema } from './offer.schema'
import { offerBlockReason } from './offer.rules'
import type { OfferEligibility } from './offers.types'
import { offerStatusCopy } from '../providerLabels'
import { useOfferEligibility, useSubmitProviderOffer } from './submit-offer.mutations'
import asapIcon from '../../../assets/provider/icon-asap.svg'
import carIcon from '../../../assets/provider/icon-car.svg'
import './OfferDialog.css'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })


const CalendarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4m8-4v4" />
  </svg>
)
const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M12 21s-7-7.2-7-12a7 7 0 0 1 14 0c0 4.8-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" />
  </svg>
)
const CashIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="6" width="18" height="12" rx="1.5" /><path d="m3 7 9 6 9-6" />
  </svg>
)

/** "تقديم عرض سعر" popup opened from a feed card. Same rules and mutation as the details page form. */
export function OfferDialog({ post, title, now, onClose }: { post: PublicPost; title: string; now: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const accountId = useProviderAccountId()
  const query = useOfferEligibility(accountId, post.id)
  const location = requestLocation(post)
  const { tr } = useLang()

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut the popup at once.
    // Removing the element on unmount already takes it out of the top layer.
    if (element.open) return
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])

  return (
    <dialog ref={dialog} className="offer-dialog" aria-labelledby={`offer-dialog-${post.id}`}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="offer-dialog-body">
        <header className="offer-dialog-head">
          <h2 id={`offer-dialog-${post.id}`}>{tr('تقديم عرض سعر', 'Make a price offer')}</h2>
          <div className="offer-dialog-tags">
            <span className="offer-dialog-tag" data-tone={post.timingType}>
              {post.timingType === 'asap' ? <img src={asapIcon} width={27} height={27} alt="" decoding="async" /> : <CalendarIcon />}
              {post.timingType === 'asap' ? tr('فوري', 'ASAP') : tr('مجدول', 'Scheduled')}
            </span>
            <span className="offer-dialog-tag" data-tone="category"><img src={carIcon} width={29} height={18} alt="" decoding="async" />{title}</span>
          </div>
        </header>

        <div className="offer-dialog-facts">
          {location && <span><PinIcon />{location}</span>}
          <span dir="ltr" aria-label={tr(`السعر الأقصى ${price.format(Number(post.maxPrice))} دولار`, `Maximum price: $${price.format(Number(post.maxPrice))}`)}>{price.format(Number(post.maxPrice))}$</span>
        </div>

        {query.isError ? (
          <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        ) : !query.data ? (
          <div className="offer-dialog-loading" role="status" aria-label={tr('جارٍ التحقق من إمكانية تقديم العرض', 'Checking whether you can make an offer')}>
            <Skeleton style={{ width: '30%', height: 16 }} />
            <Skeleton style={{ width: '100%', height: 54, borderRadius: 12 }} />
            <Skeleton style={{ width: '100%', height: 54, borderRadius: 12, marginTop: 24 }} />
          </div>
        ) : (
          <OfferDialogForm key={accountId + ':' + post.id} accountId={accountId} post={post} eligibility={query.data} now={now}
            refreshing={query.isFetching} onClose={onClose}
            checkStatus={async () => !(await query.refetch()).isError} />
        )}
      </div>
    </dialog>
  )
}

function OfferDialogForm({ accountId, post, eligibility, now, refreshing, checkStatus, onClose }: {
  accountId: string; post: PublicPost; eligibility: OfferEligibility; now: number; refreshing: boolean
  checkStatus: () => Promise<boolean>; onClose: () => void
}) {
  const { tr, t } = useLang()
  const { mutation, submitting } = useSubmitProviderOffer(accountId, post, eligibility)
  const [offeredPrice, setOfferedPrice] = useState('')
  const [note, setNote] = useState('')
  const [validation, setValidation] = useState('')
  const [needsCheck, setNeedsCheck] = useState(false)
  const locked = useRef(false)
  const cooldown = useRetryAfter(mutation.error)
  const blocked = mutation.isSuccess ? null : offerBlockReason(post, eligibility, now)
  const amount = price.format(Number(post.maxPrice))
  const status = mutation.error instanceof ApiError && mutation.error.details.kind === 'http' ? mutation.error.details.status : undefined
  const message = status === 403 ? tr('لا تملك صلاحية تقديم هذا العرض.', 'You do not have permission to submit this offer.')
    : status === 409 ? tr('تغيّر الطلب أو عرضك. راجع حالته الحالية.', 'The request or your offer changed. Review its current status.')
    : status === 429 ? tr('طلبات كثيرة. انتظر قليلًا ثم حاول مجددًا.', 'Too many requests. Wait a moment, then try again.')
    : status === 400 ? tr('راجع سعر العرض وحاول مجددًا.', 'Review your offer price and try again.')
    : tr('تعذّر تأكيد إرسال العرض. تحقّق من حالته قبل المحاولة مجددًا.', 'Your offer could not be confirmed. Check its status before trying again.')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current || submitting || refreshing || cooldown.blocked || needsCheck) return
    const reason = offerBlockReason(post, eligibility)
    if (reason) { setValidation(reason); return }
    const parsed = createOfferSchema(post.maxPrice).safeParse({ offeredPrice: offeredPrice.trim() })
    if (!parsed.success) { setValidation(parsed.error.issues[0]?.message || tr('أدخل سعرًا صالحًا.', 'Enter a valid price.')); return }
    setValidation('')
    locked.current = true
    try { await mutation.mutateAsync(parsed.data) }
    catch (error) {
      const code = error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
      setNeedsCheck(!code || ![400, 403, 409, 429].includes(code))
    } finally { locked.current = false }
  }

  if (mutation.isSuccess) {
    return (
      <div className="offer-dialog-done">
        <p className="alert alert--success" role="status">{tr('تم إرسال عرضك بنجاح. ستجده في صفحة عروضي.', 'Your offer was sent. You will find it in My offers.')}</p>
        <div className="offer-dialog-actions">
          <button type="button" className="offer-dialog-button offer-dialog-button--ghost" onClick={onClose} autoFocus>{tr('إغلاق', 'Close')}</button>
        </div>
      </div>
    )
  }

  const disabled = submitting || refreshing || cooldown.blocked || needsCheck
  return (
    <form className="offer-dialog-form" onSubmit={submit} noValidate>
      {eligibility.existingOffer && (
        <p className="offer-dialog-note">{tr('عرضك الحالي:', 'Your current offer:')} <span dir="ltr">{price.format(Number(eligibility.existingOffer.offeredPrice))}$</span> — {t(offerStatusCopy[eligibility.existingOffer.status])}</p>
      )}
      {blocked && <p className="alert alert--warning" role="status">{blocked}</p>}
      {mutation.isError && <p className="alert alert--error" role="alert">{message}</p>}
      {cooldown.blocked && <p className="alert alert--warning" role="status">{tr(`حاول مجددًا بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</p>}
      {needsCheck && (
        <button type="button" className="offer-dialog-button offer-dialog-button--ghost" disabled={refreshing || submitting || cooldown.blocked}
          onClick={() => { void checkStatus().then(ok => { if (ok) { setNeedsCheck(false); mutation.reset() } }) }}>
          {tr('التحقق من حالة العرض', 'Check offer status')}
        </button>
      )}

      {!blocked && (
        <fieldset disabled={disabled}>
          <label className="offer-dialog-label" htmlFor={`offer-price-${post.id}`}>{tr('السعر المقترح', 'Your price')}</label>
          <div className="offer-dialog-field" data-invalid={Boolean(validation) || undefined}>
            <CashIcon />
            <input id={`offer-price-${post.id}`} name="offeredPrice" inputMode="decimal" autoComplete="off" required autoFocus
              placeholder={tr(`أدخل سعرك (بحد أقصى ${amount}$)`, `Enter your price (up to $${amount})`)} value={offeredPrice}
              aria-describedby={`offer-hint-${post.id}`} aria-invalid={Boolean(validation)}
              onChange={event => { setOfferedPrice(event.target.value); setValidation('') }} />
          </div>
          <p id={`offer-hint-${post.id}`} className="offer-dialog-hint">{tr('يجب أن يكون المبلغ أكبر من 0 ولا يتجاوز السعر الأقصى.', 'The amount must be more than 0 and no higher than the maximum price.')}</p>
          {validation && <p className="offer-dialog-error" role="alert">{validation}</p>}

          <label className="offer-dialog-label offer-dialog-label--spaced" htmlFor={`offer-note-${post.id}`}>{tr('ملاحظة للعميل (اختياري)', 'Note to the client (optional)')}</label>
          <div className="offer-dialog-field">
            <input id={`offer-note-${post.id}`} name="note" maxLength={300} autoComplete="off" value={note}
              placeholder={tr('مثال: أستطيع البدء خلال 30 دقيقة أو أوضح تفاصيل إضافية', 'e.g. I can start within 30 minutes, or add more details')} onChange={event => setNote(event.target.value)} />
          </div>
        </fieldset>
      )}

      <div className="offer-dialog-actions">
        {!blocked && (
          <button type="submit" className="offer-dialog-button offer-dialog-button--primary" disabled={disabled}>
            {submitting ? tr('جارٍ الإرسال…', 'Sending…') : tr('إرسال العرض', 'Send offer')}
          </button>
        )}
        <button type="button" className="offer-dialog-button offer-dialog-button--ghost" onClick={onClose}>
          {blocked ? tr('إغلاق', 'Close') : tr('إلغاء', 'Cancel')}
        </button>
      </div>
    </form>
  )
}
