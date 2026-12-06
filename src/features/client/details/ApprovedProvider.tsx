import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { StarIcon } from '../../landing/components/LandingIcons'
import { useLang } from '../../../shared/i18n/i18n'
import { PhoneIcon } from '../../../layouts/PageParts'
import { getAssignedProviderPhone } from '../jobs/jobs.contact'
import { getClientJobActions, getJobStatusLabel } from '../jobs/jobs.rules'
import type { JobLifecyclePost } from '../jobs/jobs.types'
import type { PostOffer } from '../offers/offers.types'

const loadProfileDialog = () => import('./ProviderProfileDialog')
const ProviderProfileDialog = lazy(() => loadProfileDialog().then(m => ({ default: m.ProviderProfileDialog })))

const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

/** "مزوّد الخدمة المعتمد" card: the one provider left once an offer is accepted, with their phone while the job runs. */
export function ApprovedProviderCard({ offer, post, hidePhone }: { offer: PostOffer; post: JobLifecyclePost; hidePhone: boolean }) {
  const { tr } = useLang()
  const [profileOpen, setProfileOpen] = useState(false)
  const { provider } = offer
  const phone = hidePhone ? null : getAssignedProviderPhone(post)
  const rated = provider.completedJobsCount > 0 && provider.avgRating
  return (
    <article className="approved-card">
      <div className="approved-card-head">
        <div className="post-offer-provider">
          {provider.photoUrl
            ? <img className="post-offer-avatar" src={provider.photoUrl} alt="" width={50} height={50} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            : <span className="post-offer-avatar" aria-hidden="true">{provider.displayName.trim().charAt(0)}</span>}
          <div>
            <button type="button" className="post-offer-name" aria-haspopup="dialog"
              onPointerEnter={() => void loadProfileDialog()} onFocus={() => void loadProfileDialog()} onClick={() => setProfileOpen(true)}>{provider.displayName}</button>
            <p className="post-offer-stats">
              {rated
                ? <span className="post-offer-rating"><StarIcon filled size={16} />{provider.avgRating!.toFixed(1)}</span>
                : <span className="post-offer-rating">{tr('جديد', 'New')}</span>}
              <span>({tr(`${provider.completedJobsCount} مهمة منجزة`, `${provider.completedJobsCount} ${provider.completedJobsCount === 1 ? 'task' : 'tasks'} completed`)})</span>
            </p>
          </div>
        </div>
        <span className="approved-card-status" aria-live="polite">{getJobStatusLabel(post)}</span>
      </div>

      {phone && (
        <div className="approved-card-phone">
          <div>
            <span>{tr('رقم الهاتف :', 'Phone number:')}</span>
            <bdi dir="ltr">{phone}</bdi>
          </div>
          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} aria-label={tr(`اتصال بـ ${provider.displayName}`, `Call ${provider.displayName}`)}><PhoneIcon /></a>
        </div>
      )}
      <p className="approved-card-note">
        {tr('بيانات التواصل ظاهرة فقط أثناء التنفيذ، وتُخفى بعد الإكمال أو الإلغاء.', 'Contact details show only while the job runs, and are hidden once it is completed or cancelled.')}
      </p>

      {profileOpen && (
        <Suspense fallback={null}>
          <ProviderProfileDialog offer={offer} canAccept={false} disabled onAccept={() => {}} onClose={() => setProfileOpen(false)} />
        </Suspense>
      )}
    </article>
  )
}

const CheckMark = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7" /></svg>
)
const Cycle = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5" /></svg>
)
const Lock = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Zm2 0h6V7a3 3 0 0 0-6 0Z" /></svg>
)

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
)

/** Small popup holding the cancel or complete form, as in the design. */
function ActionDialog({ title, error, onClose, children }: { title: string; error?: string; onClose: () => void; children: ReactNode }) {
  const { tr } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut the popup at once.
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])
  return (
    <dialog ref={dialog} className="job-scope action-dialog" aria-label={title}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <header className="action-dialog-head">
        <h2>{title}</h2>
        <button type="button" className="action-dialog-x" aria-label={tr('إغلاق', 'Close')} onClick={onClose}><CloseIcon /></button>
      </header>
      {error && <p className="alert alert--error" role="alert">{error}</p>}
      {children}
    </dialog>
  )
}

/** "ملخص الضمان وسياسة الإلغاء" with the "إتمام الطلب" / "إلغاء الطلب" buttons that open their popups. */
export function GuaranteeAndActions({ post, amount, completeForm, cancelForm, completeError, cancelError }: {
  post: JobLifecyclePost
  amount?: number
  completeForm: ReactNode
  cancelForm: (close: () => void) => ReactNode
  completeError?: string
  cancelError?: string
}) {
  const { tr } = useLang()
  const [open, setOpen] = useState<'complete' | 'cancel' | null>(null)
  const actions = getClientJobActions(post)
  const canComplete = actions.includes('completeAndRate')
  const canCancel = actions.includes('cancelAndReopen')
  const value = amount == null ? '' : ` (${'$'}${price.format(amount)})`
  const close = () => setOpen(null)

  return (
    <section className="guarantee" aria-labelledby="guarantee-title">
      <h2 id="guarantee-title" className="landing-title">{tr('ملخص الضمان وسياسة الإلغاء :', 'Guarantee and cancellation policy:')}</h2>
      <ul className="guarantee-card">
        <li data-tone="ok">
          <CheckMark />
          <div>
            <strong>{tr('حجز الضمان:', 'Guarantee hold:')}</strong>
            <p>{tr(`يُحفظ المبلغ${value} لدى أبشر ويُحرّر للمزود عند تأكيد الإتمام.`, `The amount${value} is held by Absher and released to the provider when you confirm completion.`)}</p>
          </div>
        </li>
        <li data-tone="refund">
          <Cycle />
          <div>
            <strong>{tr('قبل الانطلاق / في الطريق:', 'Before departure / on the way:')}</strong>
            <p>{tr('استرداد 100% قبل الانطلاق، وتقسيم 50/50 أثناء الطريق.', 'Full refund before departure, and a 50/50 split while on the way.')}</p>
          </div>
        </li>
        <li data-tone="locked">
          <Lock />
          <div>
            <strong>{tr('بعد بدء العمل:', 'After work starts:')}</strong>
            <p>{tr('يُقفل خيار الإلغاء لحماية حقوق الطرفين أثناء التنفيذ.', 'Cancellation is locked to protect both sides while the job runs.')}</p>
          </div>
        </li>
      </ul>

      {(canComplete || canCancel) && (
        <div className="guarantee-actions">
          <button type="button" className="guarantee-complete" disabled={!canComplete} aria-haspopup="dialog"
            onClick={() => setOpen('complete')}>{tr('إتمام الطلب', 'Complete request')}</button>
          <button type="button" className="guarantee-cancel" disabled={!canCancel} aria-haspopup="dialog"
            title={canCancel ? undefined : tr('لا يمكن الإلغاء بعد بدء العمل.', 'Cancellation is locked after work starts.')}
            onClick={() => setOpen('cancel')}>{tr('إلغاء الطلب', 'Cancel request')}</button>
        </div>
      )}
      {/* A popup closes by itself once its action is no longer available (the job completed or was cancelled). */}
      {open === 'complete' && canComplete && (
        <ActionDialog title={tr('تقييم الخدمة :', 'Rate the service:')} error={completeError} onClose={close}>{completeForm}</ActionDialog>
      )}
      {open === 'cancel' && canCancel && (
        <ActionDialog title={tr('إلغاء الطلب', 'Cancel the request')} error={cancelError} onClose={close}>{cancelForm(close)}</ActionDialog>
      )}
    </section>
  )
}
