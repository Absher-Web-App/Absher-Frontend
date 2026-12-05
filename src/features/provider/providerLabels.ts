import { ApiError } from '../../shared/api/apiError.ts'
import { intlLocale, pick, type Text } from '../../shared/i18n/i18n.ts'
import type { EarningView } from './earnings/earnings.rules.ts'
import { jobStageInfo } from './jobs/jobs.rules.ts'
import type { ProviderOfferStatus } from './offers/offers.types.ts'
import type { OfferView } from './offers/offer-status.rules.ts'

/*
 * Wording for the provider pages, in both languages (render with t()).
 * These maps decide what the designed pages show, keyed by the same states as the rule modules.
 */

export type BadgeTone = 'active' | 'waiting' | 'completed' | 'cancelled' | 'expired'

export const offerViewCopy: Record<OfferView, { label: Text; description: Text; tone: BadgeTone }> = {
  awaiting_client: {
    label: { ar: 'بانتظار العميل', en: 'Waiting for client' },
    description: { ar: 'لم يختر العميل عرضًا بعد.', en: 'The client has not chosen an offer yet.' },
    tone: 'waiting',
  },
  post_closed: {
    label: { ar: 'الطلب مغلق', en: 'Request closed' },
    description: { ar: 'لم يعد هذا الطلب يستقبل عروضًا.', en: 'This request is no longer accepting offers.' },
    tone: 'expired',
  },
  active_job: {
    label: { ar: 'عمل جارٍ', en: 'Active job' },
    description: { ar: 'اختار العميل عرضك، والمبلغ محجوز حتى إتمام العمل.', en: 'The client chose your offer. The payment is held until the job is done.' },
    tone: 'active',
  },
  job_completed: {
    label: { ar: 'مكتمل', en: 'Completed' },
    description: { ar: 'أكّد العميل إتمام العمل.', en: 'The client confirmed the job is done.' },
    tone: 'completed',
  },
  not_selected: {
    label: { ar: 'لم يُختر', en: 'Not selected' },
    description: { ar: 'اختار العميل عرضًا آخر أو ألغى الطلب.', en: 'The client chose another offer or cancelled the request.' },
    tone: 'expired',
  },
  cancelled_by_client: {
    label: { ar: 'ألغاه العميل', en: 'Cancelled by client' },
    description: { ar: 'ألغى العميل بعد اختيارك، وتُطبَّق قواعد الإلغاء على المستحقات.', en: 'The client cancelled after choosing you. Cancellation rules apply to your payout.' },
    tone: 'cancelled',
  },
  withdrawn: {
    label: { ar: 'مسحوب', en: 'Withdrawn' },
    description: { ar: 'تم سحب هذا العرض.', en: 'This offer was withdrawn.' },
    tone: 'expired',
  },
  out_of_sync: {
    label: { ar: 'جارٍ التحديث…', en: 'Updating…' },
    description: { ar: 'تغيّر هذا العرض. حدّث الصفحة لرؤية حالته الحالية.', en: 'This offer changed. Refresh to see its current status.' },
    tone: 'waiting',
  },
}

/** The offer's own status, as shown next to an existing offer. */
export const offerStatusCopy: Record<ProviderOfferStatus, Text> = {
  pending: { ar: 'بانتظار رد العميل', en: 'Awaiting client reply' },
  accepted: { ar: 'مقبول', en: 'Accepted' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
  cancelled: { ar: 'ملغى', en: 'Cancelled' },
  withdrawn: { ar: 'مسحوب', en: 'Withdrawn' },
}

/** Job stages: the rule module already words them in both languages. */
export const jobStageCopy = jobStageInfo

export const jobSteps: readonly Text[] = [jobStageInfo.assigned.label, jobStageInfo.on_the_way.label, jobStageInfo.in_progress.label]

export const earningViewCopy: Record<EarningView, { label: Text; description: Text; tone: BadgeTone }> = {
  held: {
    label: { ar: 'محجوز', en: 'Held' },
    description: { ar: 'المبلغ محجوز أثناء العمل، وتُحدَّد مستحقاتك عند التحويل.', en: 'The payment is held during the job. Your payout is set when it is released.' },
    tone: 'waiting',
  },
  release_pending: {
    label: { ar: 'التحويل قيد المعالجة', en: 'Release pending' },
    description: { ar: 'أكمل العميل العمل، وتظهر مستحقاتك بعد التسوية.', en: 'The client completed the job. Your payout appears once it is settled.' },
    tone: 'waiting',
  },
  settlement_pending: {
    label: { ar: 'التسوية قيد المعالجة', en: 'Settlement pending' },
    description: { ar: 'تتم معالجة تسوية الإلغاء، وتظهر المبالغ بعد التأكيد.', en: 'The cancellation settlement is being processed. Amounts appear after confirmation.' },
    tone: 'waiting',
  },
  released: {
    label: { ar: 'محوّل لك', en: 'Paid to you' },
    description: { ar: 'أكمل العميل العمل وحُوّل المبلغ لك بعد خصم رسوم المنصة.', en: 'The client completed the job and the payment was released to you, less the platform fee.' },
    tone: 'active',
  },
  refunded_full: {
    label: { ar: 'مسترد للعميل', en: 'Refunded to client' },
    description: { ar: 'ألغى العميل قبل انطلاقك، فاستُرد المبلغ كاملًا. لا مستحقات لهذا العمل.', en: 'The client cancelled before you set off, so the full amount was refunded. No payout for this job.' },
    tone: 'cancelled',
  },
  split_50_50: {
    label: { ar: 'مقسوم 50/50', en: '50/50 split' },
    description: { ar: 'ألغى العميل بعد انطلاقك، فقُسم المبلغ: النصف لك والنصف للعميل.', en: 'The client cancelled after you set off, so the amount was split: half to you, half to the client.' },
    tone: 'completed',
  },
}

/**
 * Message for a failed provider read (same cases as describeLoadError). `what` names the data in
 * both languages, e.g. { ar: 'عروضك', en: 'your offers' }.
 */
export function loadErrorMessage(error: Error, what: Text) {
  if (error instanceof ApiError) {
    if (error.details.kind === 'invalid-response') return pick(`وصلت بيانات ${what.ar} بصيغة غير متوقعة.`, `The server sent ${what.en} in an unexpected format.`)
    if (error.details.kind === 'network') return pick('تعذّر الوصول إلى الخادم. تحقّق من اتصالك وحاول مجددًا.', 'Could not reach the server. Check your connection and try again.')
    if (error.details.kind === 'http' && error.details.status === 403) return pick(`لا تملك صلاحية عرض ${what.ar}.`, `You do not have permission to view ${what.en}.`)
  }
  return pick(`تعذّر تحميل ${what.ar}.`, `Could not load ${what.en}.`)
}

export function formatDateTime(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleString(intlLocale(), { dateStyle: 'medium', timeStyle: 'short' }) : '—'
}
