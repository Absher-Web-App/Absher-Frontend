import type { Text } from '../../../shared/i18n/i18n.ts'
import type { PaymentStatus } from './payments.types.ts'

/** Payment status names; read with t() or text() so they follow the current language. */
export const paymentStatusLabels: Record<PaymentStatus, Text> = {
  held: { ar: 'محجوز', en: 'Held' },
  released: { ar: 'تم التحويل للمزوّد', en: 'Released' },
  refunded_full: { ar: 'مسترد بالكامل', en: 'Fully refunded' },
  split_50_50: { ar: 'تأكّد التقسيم 50/50', en: '50/50 split confirmed' },
}
