import type { CSSProperties } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import type { PostStatus } from '../posts/posts.types'

const CheckIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
)

const OfferIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="2.4" />
  </svg>
)

const ProgressIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 3v.01M18.4 5.6v.01M21 12v.01M18.4 18.4v.01M12 21v.01M5.6 18.4v.01M3 12v.01M5.6 5.6v.01" />
  </svg>
)

const DoneIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3h6v1M9 12h4M9 16h2m3-1 1.5 1.5L18 14" />
  </svg>
)

const steps = [
  { id: 'posted', label: { ar: 'نشر الطلب', en: 'Request posted' }, icon: <CheckIcon /> },
  { id: 'accepted', label: { ar: 'قبول عرض', en: 'Offer accepted' }, icon: <OfferIcon /> },
  { id: 'progress', label: { ar: 'قيد التنفيذ', en: 'In progress' }, icon: <ProgressIcon /> },
  { id: 'done', label: { ar: 'تم انجاز الطلب', en: 'Request completed' }, icon: <DoneIcon /> },
]

const reached: Record<PostStatus, number> = {
  open: 0,
  cancelled: 0,
  assigned: 1,
  on_the_way: 2,
  in_progress: 2,
  completed: 3,
}

/** "حالة الطلب": the four request stages, with every reached stage in green. */
export function RequestStatusSteps({ status }: { status: PostStatus }) {
  const { tr, t } = useLang()
  const current = reached[status]
  return (
    <section className="post-steps" aria-labelledby="post-steps-title">
      <h2 id="post-steps-title">{tr('حالة الطلب :', 'Request status:')}</h2>
      {status === 'cancelled' && <p className="post-steps-note">{tr('تم إلغاء هذا الطلب.', 'This request was cancelled.')}</p>}
      {/* Keyed by status, so the steps fill again, one after another, whenever the request moves on. */}
      <ol key={status} data-status={status}>
        {steps.map((step, index) => (
          <li
            key={step.id}
            data-done={index <= current}
            data-link-done={index < current}
            aria-current={index === current ? 'step' : undefined}
            style={{ '--step-index': index } as CSSProperties}
          >
            <span className="post-steps-dot">{step.icon}</span>
            <span className="post-steps-label">{t(step.label)}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
