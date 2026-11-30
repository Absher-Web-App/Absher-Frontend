import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { EarningsTotalsView } from '../../features/provider/earnings/components/EarningsTotalsView'
import { EARNINGS_PAGE_SIZE, useEarnings } from '../../features/provider/earnings/earnings.queries'
import { formatAmount, getEarningInfo } from '../../features/provider/earnings/earnings.rules'
import { earningsSource } from '../../features/provider/providerSources'
import { ProviderDevTools } from '../../features/provider/ProviderDevTools'

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : '—')

// Unstyled placeholder until the UI/UX designs are ready.
export function EarningsPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const [page, setPage] = useState(1)
  const query = useEarnings({ page, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)

  return (
    <section>
      <p><Link to="/provider">← Dashboard</Link></p>
      <h1>Earnings</h1>
      <ProviderDevTools />

      {!isProvider ? (
        <p role="alert">Sign in as a provider to see your earnings.</p>
      ) : query.isPending ? (
        <p role="status">Loading your earnings…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>{describeLoadError(query.error, 'earnings')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
        </div>
      ) : query.data.total === 0 ? (
        <p>No payments yet. A payment is held when a client accepts one of your offers.</p>
      ) : (
        <>
          <EarningsTotalsView page={query.data} />
          <table>
            <thead>
              <tr><th>Job</th><th>Status</th><th>Held amount</th><th>Platform fee</th><th>Your payout</th><th>Refunded to client</th><th>Held at</th><th>Settled at</th></tr>
            </thead>
            <tbody>
              {query.data.items.map(entry => {
                const info = getEarningInfo(entry)
                const money = (amount: number) => formatAmount(amount, query.data.currency)
                return (
                  <tr key={entry.id}>
                    <td>{entry.postId}</td>
                    <td><strong>{info.label}</strong><br /><small>{info.description}</small></td>
                    <td>{money(entry.totalAmount)}</td>
                    <td>{info.payout === null ? '—' : money(entry.platformFeeAmount)}</td>
                    <td>{info.payout === null ? <em>Not settled yet</em> : <strong>{money(info.payout)}</strong>}</td>
                    <td>{info.payout === null ? '—' : money(entry.clientRefundAmount)}</td>
                    <td>{date(entry.heldAt)}</td>
                    <td>{date(entry.settledAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p>
            <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>{' '}
            Page {page} of {Math.max(1, Math.ceil(query.data.total / EARNINGS_PAGE_SIZE))}{' '}
            <button type="button" disabled={page * EARNINGS_PAGE_SIZE >= query.data.total} onClick={() => setPage(p => p + 1)}>Next</button>{' '}
            <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>Refresh</button>
            {query.isFetching ? ' Refreshing…' : ''}
          </p>
          <p><small>Amounts are exactly what the server settled. No currency is shown unless the server provides one.</small></p>
        </>
      )}
    </section>
  )
}
