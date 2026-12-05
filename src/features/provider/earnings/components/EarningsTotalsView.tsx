import { ClockIcon, StatTile, WalletIcon } from '../../../../layouts/PageParts'
import { formatAmount } from '../earnings.rules'
import type { EarningsPage } from '../earnings.types'

export function EarningsTotalsView({ page }: { page: EarningsPage }) {
  if (!page.totals) {
    // Summing one page would be wrong for longer histories, so we never do it.
    return <p className="alert alert--info" role="status">لا يرسل الخادم الإجماليات بعد.</p>
  }
  return (
    <div className="app-stat-grid">
      <StatTile icon={<WalletIcon />} tone="lime" label="حُوّل لك" value={formatAmount(page.totals.paidOut, page.currency)}
        hint="الأعمال المكتملة والمقسومة، بعد الرسوم" />
      <StatTile icon={<ClockIcon />} tone="amber" label="ما زال محجوزًا" value={formatAmount(page.totals.held, page.currency)}
        hint="يصبح لك عندما يؤكد العميل إتمام العمل" />
    </div>
  )
}
