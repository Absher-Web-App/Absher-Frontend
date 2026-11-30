import { formatAmount } from '../earnings.rules'
import type { EarningsPage } from '../earnings.types'

// Unstyled placeholder until the UI/UX designs are ready.
export function EarningsTotalsView({ page }: { page: EarningsPage }) {
  if (!page.totals) {
    // Summing one page would be wrong for longer histories, so we never do it.
    return <p>Totals are not provided by the server yet.</p>
  }
  return (
    <dl>
      <dt>Paid out to you</dt>
      <dd><strong>{formatAmount(page.totals.paidOut, page.currency)}</strong> (released jobs and 50/50 splits, after fees)</dd>
      <dt>Still on hold</dt>
      <dd>{formatAmount(page.totals.held, page.currency)} (not yours until the client completes the job)</dd>
    </dl>
  )
}
