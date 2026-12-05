import { ApiError } from '../../shared/api/apiError.ts'
import type { EarningView } from './earnings/earnings.rules.ts'
import type { ActiveJobStatus } from './offers/offers.types.ts'
import type { OfferView } from './offers/offer-status.rules.ts'

/*
 * Arabic wording for the provider pages. The rule modules keep their own (tested) copy;
 * these maps only decide what the designed pages show, keyed by the same states.
 */

export type BadgeTone = 'active' | 'waiting' | 'completed' | 'cancelled' | 'expired'

export const offerViewCopy: Record<OfferView, { label: string; description: string; tone: BadgeTone }> = {
  awaiting_client: { label: 'بانتظار العميل', description: 'لم يختر العميل عرضًا بعد.', tone: 'waiting' },
  post_closed: { label: 'الطلب مغلق', description: 'لم يعد هذا الطلب يستقبل عروضًا.', tone: 'expired' },
  active_job: { label: 'عمل جارٍ', description: 'اختار العميل عرضك، والمبلغ محجوز حتى إتمام العمل.', tone: 'active' },
  job_completed: { label: 'مكتمل', description: 'أكّد العميل إتمام العمل.', tone: 'completed' },
  not_selected: { label: 'لم يُختر', description: 'اختار العميل عرضًا آخر أو ألغى الطلب.', tone: 'expired' },
  cancelled_by_client: { label: 'ألغاه العميل', description: 'ألغى العميل بعد اختيارك، وتُطبَّق قواعد الإلغاء على المستحقات.', tone: 'cancelled' },
  withdrawn: { label: 'مسحوب', description: 'تم سحب هذا العرض.', tone: 'expired' },
  out_of_sync: { label: 'جارٍ التحديث…', description: 'تغيّر هذا العرض. حدّث الصفحة لرؤية حالته الحالية.', tone: 'waiting' },
}

export const jobStageCopy: Record<ActiveJobStatus, { step: 1 | 2 | 3; label: string; description: string; nextStep: string }> = {
  assigned: {
    step: 1,
    label: 'تم اختيارك',
    description: 'اختارك العميل والمبلغ محجوز. إذا ألغى العميل الآن يُسترد له المبلغ كاملًا.',
    nextStep: 'اضغط «انطلقت للعميل» عند خروجك.',
  },
  on_the_way: {
    step: 2,
    label: 'في الطريق',
    description: 'أنت في الطريق. إذا ألغى العميل الآن يُقسم المبلغ المحجوز مناصفة بينكما.',
    nextStep: 'اضغط «بدء العمل» عند وصولك والبدء بالمهمة.',
  },
  in_progress: {
    step: 3,
    label: 'قيد التنفيذ',
    description: 'لم يعد بإمكان العميل الإلغاء. يُحوَّل المبلغ لك عندما يؤكد العميل إتمام العمل.',
    nextStep: 'أنهِ العمل، وسيؤكده العميل ويقيّمه.',
  },
}

export const jobSteps = ['تم اختيارك', 'في الطريق', 'قيد التنفيذ'] as const

export const earningViewCopy: Record<EarningView, { label: string; description: string; tone: BadgeTone }> = {
  held: { label: 'محجوز', description: 'المبلغ محجوز أثناء العمل، وتُحدَّد مستحقاتك عند التحويل.', tone: 'waiting' },
  release_pending: { label: 'التحويل قيد المعالجة', description: 'أكمل العميل العمل، وتظهر مستحقاتك بعد التسوية.', tone: 'waiting' },
  settlement_pending: { label: 'التسوية قيد المعالجة', description: 'تتم معالجة تسوية الإلغاء، وتظهر المبالغ بعد التأكيد.', tone: 'waiting' },
  released: { label: 'محوّل لك', description: 'أكمل العميل العمل وحُوّل المبلغ لك بعد خصم رسوم المنصة.', tone: 'active' },
  refunded_full: { label: 'مسترد للعميل', description: 'ألغى العميل قبل انطلاقك، فاستُرد المبلغ كاملًا. لا مستحقات لهذا العمل.', tone: 'cancelled' },
  split_50_50: { label: 'مقسوم 50/50', description: 'ألغى العميل بعد انطلاقك، فقُسم المبلغ: النصف لك والنصف للعميل.', tone: 'completed' },
}

/** Arabic message for a failed provider read (same cases as describeLoadError). */
export function loadErrorMessage(error: Error, what: string) {
  if (error instanceof ApiError) {
    if (error.details.kind === 'invalid-response') return `وصلت بيانات ${what} بصيغة غير متوقعة.`
    if (error.details.kind === 'network') return 'تعذّر الوصول إلى الخادم. تحقّق من اتصالك وحاول مجددًا.'
    if (error.details.kind === 'http' && error.details.status === 403) return `لا تملك صلاحية عرض ${what}.`
  }
  return `تعذّر تحميل ${what}.`
}

export function formatDateTime(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
}
