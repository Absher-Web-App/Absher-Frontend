import type { Text } from '../../../shared/i18n/i18n.ts'
import { priceMinorUnits } from '../feed/feedFilters.schema.ts'
import { activeJobStatuses } from '../offers/offers.types.ts'
import type { ActiveJobStatus, OfferPostStatus } from '../offers/offers.types.ts'

export function isActiveJobStatus(status: OfferPostStatus): status is ActiveJobStatus {
  return (activeJobStatuses as readonly string[]).includes(status)
}

export interface JobStageInfo {
  /** 1 = assigned, 2 = on the way, 3 = in progress. */
  step: 1 | 2 | 3
  label: Text
  description: Text
  nextStep: Text
}

/** Provider job actions and the single transition each one is allowed to make. */
export type JobAction = 'depart' | 'start'

export const jobActionRules: Record<JobAction, { from: ActiveJobStatus; to: ActiveJobStatus }> = {
  depart: { from: 'assigned', to: 'on_the_way' },
  // The backend stamps started_at; from then on the client can no longer cancel (409).
  start: { from: 'on_the_way', to: 'in_progress' },
}

/**
 * Whether the cached job allows the action. The backend is still the authority
 * (it returns 409 when the job changed), this just hides impossible buttons.
 * Only the chosen provider ever has an ActiveJob, so ownership is implied.
 */
export function canPerformJobAction(job: { post: { status: ActiveJobStatus } }, action: JobAction) {
  return job.post.status === jobActionRules[action].from
}

/**
 * What a client cancellation would pay out once the provider is on the way,
 * using the backend's minor-unit math (US-11): providerCents = round(total / 2).
 * Shown as a preview only; the backend computes the real settlement.
 */
export function onTheWayCancellationSplit(heldAmount: string | number) {
  const totalCents = typeof heldAmount === 'number' ? Math.round(heldAmount * 100) : Number(priceMinorUnits(heldAmount))
  const providerCents = Math.round(totalCents / 2)
  return { providerPayout: providerCents / 100, clientRefund: (totalCents - providerCents) / 100 }
}

/** Locked lifecycle rules (blueprint 4.4), phrased for the provider in both languages. */
export const jobStageInfo: Record<ActiveJobStatus, JobStageInfo> = {
  assigned: {
    step: 1,
    label: { ar: 'تم اختيارك', en: 'Assigned' },
    description: {
      ar: 'اختارك العميل والمبلغ محجوز. إذا ألغى العميل الآن يُسترد له المبلغ كاملًا.',
      en: 'The client chose you and the payment is held. If the client cancels now, they get a full refund.',
    },
    nextStep: { ar: 'اضغط «انطلقت للعميل» عند خروجك.', en: 'Tap "I\'m on my way" when you set off.' },
  },
  on_the_way: {
    step: 2,
    label: { ar: 'في الطريق', en: 'On the way' },
    description: {
      ar: 'أنت في الطريق. إذا ألغى العميل الآن يُقسم المبلغ المحجوز مناصفة بينكما.',
      en: 'You are on your way. If the client cancels now, the held payment is split 50/50 between you.',
    },
    nextStep: { ar: 'اضغط «بدء العمل» عند وصولك والبدء بالمهمة.', en: 'Tap "Start job" when you arrive and begin the work.' },
  },
  in_progress: {
    step: 3,
    label: { ar: 'قيد التنفيذ', en: 'In progress' },
    description: {
      ar: 'لم يعد بإمكان العميل الإلغاء. يُحوَّل المبلغ لك عندما يؤكد العميل إتمام العمل.',
      en: 'The client can no longer cancel. The payment is released to you when the client marks the job as done.',
    },
    nextStep: { ar: 'أنهِ العمل، وسيؤكده العميل ويقيّمه.', en: 'Finish the work. The client will confirm and rate the job.' },
  },
}
