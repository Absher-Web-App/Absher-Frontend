import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { Skeleton } from '../../../shared/ui/Skeleton'
import { requestLocation } from '../../client/home/requestFilters'
import { ProviderQueryError } from '../components/ProviderQueryError'
import type { PublicPost } from '../feed/feed.types'
import { useProviderAccountId } from '../useProviderAccountId'
import { createOfferSchema } from './offer.schema'
import { offerBlockReason } from './offer.rules'
import type { OfferEligibility, ProviderOfferStatus } from './offers.types'
import { useOfferEligibility, useSubmitProviderOffer } from './submit-offer.mutations'
import asapIcon from '../../../assets/provider/icon-asap.svg'
import carIcon from '../../../assets/provider/icon-car.svg'
import './OfferDialog.css'

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

/** The rules and schema speak English (tests rely on it); the dialog shows Arabic. */
const arabic: Record<string, string> = {
  'This post is no longer accepting offers.': 'لم يعد هذا الطلب يستقبل عروضًا.',
  'Your account is suspended from submitting new offers.': 'حسابك موقوف عن تقديم عروض جديدة.',
  'You cannot bid again after cancellation.': 'لا يمكنك تقديم عرض جديد على هذا الطلب بعد الإلغاء.',
  'You already have an active offer for this post.': 'لديك عرض فعّال على هذا الطلب بالفعل.',
  'Your offer cannot exceed the post maximum.': 'لا يمكن أن يتجاوز عرضك السعر الأقصى للطلب.',
  'Enter an amount with at most two decimal places.': 'أدخل مبلغًا صحيحًا بمنزلتين عشريتين كحد أقصى.',
  'Enter an amount greater than zero.': 'يجب أن يكون المبلغ أكبر من 0.',
}
const toArabic = (text: string) => arabic[text] ?? 'أدخل سعرًا صالحًا.'

const offerStatus: Record<ProviderOfferStatus, string> = {
  pending: 'بانتظار رد العميل', accepted: 'مقبول', rejected: 'مرفوض', cancelled: 'ملغى', withdrawn: 'مسحوب',
}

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
    <dialog ref={dialog} className="offer-dialog" dir="rtl" lang="ar" aria-labelledby={`offer-dialog-${post.id}`}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="offer-dialog-body">
        <header className="offer-dialog-head">
          <h2 id={`offer-dialog-${post.id}`}>تقديم عرض سعر</h2>
          <div className="offer-dialog-tags">
            <span className="offer-dialog-tag" data-tone={post.timingType}>
              {post.timingType === 'asap' ? <img src={asapIcon} width={27} height={27} alt="" /> : <CalendarIcon />}
              {post.timingType === 'asap' ? 'فوري' : 'مجدول'}
            </span>
            <span className="offer-dialog-tag" data-tone="category"><img src={carIcon} width={29} height={18} alt="" />{title}</span>
          </div>
        </header>

        <div className="offer-dialog-facts">
          {location && <span><PinIcon />{location}</span>}
          <span aria-label={`السعر الأقصى ${price.format(Number(post.maxPrice))} دولار`}>{price.format(Number(post.maxPrice))}$</span>
        </div>

        {query.isError ? (
          <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        ) : !query.data ? (
          <div className="offer-dialog-loading" role="status" aria-label="جارٍ التحقق من إمكانية تقديم العرض">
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
  const message = status === 403 ? 'لا تملك صلاحية تقديم هذا العرض.'
    : status === 409 ? 'تغيّر الطلب أو عرضك. راجع حالته الحالية.'
    : status === 429 ? 'طلبات كثيرة. انتظر قليلًا ثم حاول مجددًا.'
    : status === 400 ? 'راجع سعر العرض وحاول مجددًا.'
    : 'تعذّر تأكيد إرسال العرض. تحقّق من حالته قبل المحاولة مجددًا.'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current || submitting || refreshing || cooldown.blocked || needsCheck) return
    const reason = offerBlockReason(post, eligibility)
    if (reason) { setValidation(toArabic(reason)); return }
    const parsed = createOfferSchema(post.maxPrice).safeParse({ offeredPrice: offeredPrice.trim() })
    if (!parsed.success) { setValidation(toArabic(parsed.error.issues[0]?.message ?? '')); return }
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
        <p className="alert alert--success" role="status">تم إرسال عرضك بنجاح. ستجده في صفحة عروضي.</p>
        <div className="offer-dialog-actions">
          <button type="button" className="offer-dialog-button offer-dialog-button--ghost" onClick={onClose} autoFocus>إغلاق</button>
        </div>
      </div>
    )
  }

  const disabled = submitting || refreshing || cooldown.blocked || needsCheck
  return (
    <form className="offer-dialog-form" onSubmit={submit} noValidate>
      {eligibility.existingOffer && (
        <p className="offer-dialog-note">عرضك الحالي: {price.format(Number(eligibility.existingOffer.offeredPrice))}$ — {offerStatus[eligibility.existingOffer.status]}</p>
      )}
      {blocked && <p className="alert alert--warning" role="status">{toArabic(blocked)}</p>}
      {mutation.isError && <p className="alert alert--error" role="alert">{message}</p>}
      {cooldown.blocked && <p className="alert alert--warning" role="status">حاول مجددًا بعد {cooldown.seconds} ثانية.</p>}
      {needsCheck && (
        <button type="button" className="offer-dialog-button offer-dialog-button--ghost" disabled={refreshing || submitting || cooldown.blocked}
          onClick={() => { void checkStatus().then(ok => { if (ok) { setNeedsCheck(false); mutation.reset() } }) }}>
          التحقق من حالة العرض
        </button>
      )}

      {!blocked && (
        <fieldset disabled={disabled}>
          <label className="offer-dialog-label" htmlFor={`offer-price-${post.id}`}>السعر المقترح</label>
          <div className="offer-dialog-field" data-invalid={Boolean(validation) || undefined}>
            <CashIcon />
            <input id={`offer-price-${post.id}`} name="offeredPrice" inputMode="decimal" autoComplete="off" required autoFocus
              placeholder={`أدخل سعرك (بحد أقصى ${amount}$)`} value={offeredPrice}
              aria-describedby={`offer-hint-${post.id}`} aria-invalid={Boolean(validation)}
              onChange={event => { setOfferedPrice(event.target.value); setValidation('') }} />
          </div>
          <p id={`offer-hint-${post.id}`} className="offer-dialog-hint">يجب أن يكون المبلغ أكبر من 0 ولا يتجاوز السعر الأقصى.</p>
          {validation && <p className="offer-dialog-error" role="alert">{validation}</p>}

          <label className="offer-dialog-label offer-dialog-label--spaced" htmlFor={`offer-note-${post.id}`}>ملاحظة للعميل (اختياري)</label>
          <div className="offer-dialog-field">
            <input id={`offer-note-${post.id}`} name="note" maxLength={300} autoComplete="off" value={note}
              placeholder="مثال: أستطيع البدء خلال 30 دقيقة أو أوضح تفاصيل إضافية" onChange={event => setNote(event.target.value)} />
          </div>
        </fieldset>
      )}

      <div className="offer-dialog-actions">
        {!blocked && (
          <button type="submit" className="offer-dialog-button offer-dialog-button--primary" disabled={disabled}>
            {submitting ? 'جارٍ الإرسال…' : 'إرسال العرض'}
          </button>
        )}
        <button type="button" className="offer-dialog-button offer-dialog-button--ghost" onClick={onClose}>
          {blocked ? 'إغلاق' : 'إلغاء'}
        </button>
      </div>
    </form>
  )
}
