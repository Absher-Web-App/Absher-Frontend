import { text, type Text } from '../../../shared/i18n/i18n.ts'
import type { EarningEntry } from './earnings.types.ts'

export type EarningView = 'held' | 'release_pending' | 'settlement_pending' | 'released' | 'refunded_full' | 'split_50_50'

export interface EarningInfo {
  view: EarningView
  label: string
  description: string
  /** The settled payout from the backend, or null while nothing is settled. Never estimated. */
  payout: number | null
}

// Text pairs, read in the current language when an entry is described (never frozen at import).
const copy: Record<EarningView, { label: Text; description: Text }> = {
  held: {
    label: { ar: 'محجوز', en: 'Held' },
    description: {
      ar: 'المبلغ محجوز أثناء العمل، وتُحدَّد مستحقاتك عند التحويل.',
      en: 'The client\'s payment is on hold while the job is active. Your payout is set when it is released.',
    },
  },
  release_pending: {
    label: { ar: 'التحويل قيد المعالجة', en: 'Release pending' },
    description: {
      ar: 'أكمل العميل العمل، وتظهر مستحقاتك بعد التسوية.',
      en: 'The client completed the job. The release is being processed; your payout appears once it is settled.',
    },
  },
  settlement_pending: {
    label: { ar: 'التسوية قيد المعالجة', en: 'Settlement pending' },
    description: {
      ar: 'تتم معالجة تسوية الإلغاء، وتظهر المبالغ بعد التأكيد.',
      en: 'Cancellation settlement is being processed. Any refund or payout appears after confirmation.',
    },
  },
  released: {
    label: { ar: 'محوّل لك', en: 'Released' },
    description: {
      ar: 'أكمل العميل العمل وحُوّل المبلغ لك بعد خصم رسوم المنصة.',
      en: 'The client completed the job and the payment was released to you, less the platform fee.',
    },
  },
  refunded_full: {
    label: { ar: 'مسترد للعميل', en: 'Refunded to client' },
    description: {
      ar: 'ألغى العميل قبل انطلاقك، فاستُرد المبلغ كاملًا. لا مستحقات لهذا العمل.',
      en: 'The client cancelled before you left, so the full amount was refunded. No payout for this job.',
    },
  },
  split_50_50: {
    label: { ar: 'مقسوم 50/50', en: '50/50 split' },
    description: {
      ar: 'ألغى العميل بعد انطلاقك، فقُسم المبلغ: النصف لك والنصف للعميل.',
      en: 'The client cancelled after you left, so the held payment was split: half to you, half refunded.',
    },
  },
}

export function getEarningView(entry: Pick<EarningEntry, 'status' | 'postStatus' | 'settlementPending'>): EarningView {
  if (entry.status === 'held' && entry.postStatus === 'completed') return 'release_pending'
  if (entry.status === 'held' && entry.settlementPending) return 'settlement_pending'
  return entry.status
}

export function getEarningInfo(entry: EarningEntry): EarningInfo {
  const view = getEarningView(entry)
  const settled = entry.status === 'released' || entry.status === 'split_50_50' || entry.status === 'refunded_full'
  return { view, label: text(copy[view].label), description: text(copy[view].description), payout: settled ? entry.providerPayoutAmount : null }
}

/**
 * Formats a backend amount. Shows the currency code only if the backend sent
 * one; the frontend never assumes a currency.
 */
export function formatAmount(amount: number, currency: string | null) {
  const value = amount.toFixed(2)
  return currency ? `${value} ${currency}` : value
}
