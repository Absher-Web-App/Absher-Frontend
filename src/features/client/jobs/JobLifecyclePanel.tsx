import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useLang, type Text } from '../../../shared/i18n/i18n'
import { CheckIcon, InfoIcon, PhoneIcon } from '../../../layouts/PageParts'
import './JobLifecycle.css'
import { getAssignedProviderPhone } from './jobs.contact.ts'
import { getClientJobActions, getJobStatusLabel } from './jobs.rules.ts'
import type { ClientJobAction, JobLifecyclePost } from './jobs.types.ts'

const actionLabels: Record<ClientJobAction, Text> = {
  manageOffers: { ar: 'قبول العروض المعلّقة أو رفضها', en: 'Accept or decline pending offers' },
  cancelPost: { ar: 'إلغاء الطلب نهائيًا', en: 'Cancel post permanently' },
  cancelAndReopen: { ar: 'الإلغاء وإعادة الفتح', en: 'Cancel and reopen' },
  completeAndRate: { ar: 'الإنهاء والتقييم', en: 'Complete and rate' },
}

function statusMessage(post: JobLifecyclePost): Text {
  switch (post.status) {
    case 'open':
      return post.isExpired
        ? { ar: 'انتهت صلاحية هذا الطلب، ولا يمكنه استقبال عروض جديدة أو قبولها.', en: 'This request has expired. It cannot receive or accept new offers.' }
        : post.offersCount
          ? { ar: 'قارن العروض واختر مزوّدًا حين تكون جاهزًا.', en: 'Compare offers and choose a provider when you are ready.' }
          : { ar: 'بانتظار أن يرسل المزودون عروضهم.', en: 'Waiting for providers to send offers.' }
    case 'assigned':
      return { ar: 'بانتظار انطلاق المزوّد. تبقى بيانات التواصل متاحة ما دامت المهمة جارية.', en: 'Waiting for the provider to depart. Contact details are available while the job is active.' }
    case 'on_the_way':
      return { ar: 'المزوّد في الطريق إليك. يخضع الإلغاء الآن لسياسة التقسيم 50/50.', en: 'Your provider is on the way. Cancellation now follows the 50/50 policy.' }
    case 'in_progress':
      return { ar: 'بدأ العمل. أنهِ المهمة وقيّمها عند تسلّم الخدمة.', en: 'Work has started. Complete and rate the job when the service is delivered.' }
    case 'completed':
      return { ar: 'اكتملت المهمة. راجع سجل الدفع لمعرفة حالة تحويل المبلغ.', en: 'Job completed. Check payment history for the release status.' }
    default:
      return { ar: 'هذا الطلب مغلق. يمكنك إنشاء طلب جديد.', en: 'This request is closed. You can create a new post.' }
  }
}

function statusTone(post: JobLifecyclePost) {
  if (post.status === 'completed') return 'done'
  if (post.status === 'assigned' || post.status === 'on_the_way' || post.status === 'in_progress') return 'active'
  return 'closed'
}

/** The job after a provider is chosen: status, provider phone, timeline and what the client can do next. */
export function JobLifecyclePanel({ post, cancelAndReopenForm, completeAndRateForm }: {
  post: JobLifecyclePost
  cancelAndReopenForm?: ReactNode
  completeAndRateForm?: ReactNode
}) {
  const { locale, tr, t } = useLang()
  const dateTime = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }), [locale])
  const actions = getClientJobActions(post)
  const actionForms: Partial<Record<ClientJobAction, ReactNode>> = {
    cancelAndReopen: cancelAndReopenForm,
    completeAndRate: completeAndRateForm,
  }
  const phone = getAssignedProviderPhone(post)
  const timeline = [
    { id: 'assigned', label: tr('تم تعيين المزوّد', 'Provider assigned'), at: post.assignedAt },
    { id: 'departed', label: tr('انطلق المزوّد', 'Provider departed'), at: post.departedAt },
    { id: 'started', label: tr('بدأ العمل', 'Work started'), at: post.startedAt },
    { id: 'completed', label: tr('اكتملت المهمة', 'Job completed'), at: post.completedAt },
  ]
  const shown = timeline.some(step => step.at)
  const reached = timeline.filter(step => step.at).length
  const forms = actions.flatMap(action => actionForms[action] ? [{ action, form: actionForms[action] }] : [])
  const others = actions.filter(action => !actionForms[action])

  return (
    <section className="job-panel" aria-labelledby="job-panel-title">
      <header className="job-panel-head">
        <div>
          <h2 id="job-panel-title">{tr('مراحل المهمة', 'Job lifecycle')}</h2>
          <p className="job-panel-message">{t(statusMessage(post))}</p>
        </div>
        <span className={`job-panel-badge job-panel-badge--${statusTone(post)}`} aria-live="polite">{getJobStatusLabel(post)}</span>
      </header>

      {phone && (
        <a className="job-panel-phone" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          <span className="job-panel-phone-icon" aria-hidden="true"><PhoneIcon /></span>
          <span>
            <small>{tr('رقم المزوّد المعيّن', 'Assigned provider phone')}</small>
            <bdi dir="ltr">{phone}</bdi>
          </span>
        </a>
      )}

      {shown && (
        <ol className="job-timeline" aria-label={tr('الخط الزمني للمهمة', 'Job timeline')}>
          {timeline.map(({ id, label, at }, index) => (
            <li key={id} className={at ? 'is-done' : index === reached ? 'is-next' : undefined}>
              <span className="job-timeline-dot" aria-hidden="true">{at ? <CheckIcon /> : index + 1}</span>
              <span className="job-timeline-label">{label}</span>
              {at ? <time dateTime={at}>{dateTime.format(new Date(at))}</time> : <small>{tr('لم يحدث بعد', 'Not yet')}</small>}
            </li>
          ))}
        </ol>
      )}

      {post.status === 'in_progress' && (
        <p className="job-panel-note"><InfoIcon />{tr('لا يمكن الإلغاء بعد بدء العمل.', 'Cancellation is locked after work starts.')}</p>
      )}

      {actions.length > 0 ? (
        <>
          <h3 className="job-panel-subtitle">{tr('الإجراءات المتاحة لك', 'Available client actions')}</h3>
          {forms.length > 0 && <div className={`job-actions${forms.length > 1 ? ' job-actions--two' : ''}`}>
            {forms.map(({ action, form }) => <div key={action} className={`job-action job-action--${action}`}>{form}</div>)}
          </div>}
          {others.length > 0 && <ul className="job-panel-links">
            {others.map(action => (
              <li key={action}>
                {action === 'cancelPost'
                  ? <Link to="/client/posts">{tr('ألغِ الطلب من صفحة طلباتي', 'Cancel post from My Posts')}</Link>
                  : t(actionLabels[action])}
              </li>
            ))}
          </ul>}
        </>
      ) : (
        <p className="job-panel-note job-panel-note--muted"><InfoIcon />{tr('سجل للاطلاع فقط.', 'Read-only history.')}</p>
      )}
    </section>
  )
}
