import { ClockIcon, StatTile, WalletIcon } from '../../../../layouts/PageParts'
import { useLang } from '../../../../shared/i18n/i18n'
import { formatAmount } from '../earnings.rules'
import type { EarningsPage } from '../earnings.types'

export function EarningsTotalsView({ page }: { page: EarningsPage }) {
  const { tr } = useLang()
  if (!page.totals) {
    // Summing one page would be wrong for longer histories, so we never do it.
    return <p className="alert alert--info" role="status">{tr('لا يرسل الخادم الإجماليات بعد.', 'The server does not send totals yet.')}</p>
  }
  return (
    <div className="app-stat-grid">
      <StatTile icon={<WalletIcon />} tone="lime" label={tr('حُوّل لك', 'Paid to you')} value={formatAmount(page.totals.paidOut, page.currency)}
        hint={tr('الأعمال المكتملة والمقسومة، بعد الرسوم', 'Completed and split jobs, after fees')} />
      <StatTile icon={<ClockIcon />} tone="amber" label={tr('ما زال محجوزًا', 'Still held')} value={formatAmount(page.totals.held, page.currency)}
        hint={tr('يصبح لك عندما يؤكد العميل إتمام العمل', 'Yours once the client confirms the job is done')} />
    </div>
  )
}
