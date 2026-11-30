import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { useMyOffers } from '../../features/provider/offers/my-offers.queries'
import { getOfferStatusInfo } from '../../features/provider/offers/offer-status.rules'
import { myOffersSource } from '../../features/provider/providerSources'
import { ProviderDevTools } from '../../features/provider/ProviderDevTools'

// Unstyled placeholder until the UI/UX designs are ready.
const PAGE_SIZE = 5

export function MyOffersPage() {
  const session = useSession()
  const [page, setPage] = useState(1)
  const query = useMyOffers({ page, pageSize: PAGE_SIZE }, myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  const totalPages = query.data ? Math.max(1, Math.ceil(query.data.total / PAGE_SIZE)) : 1
  // Evaluate expiry against the time the data was fetched; refetch-on-focus keeps it current.
  const rows = (query.data?.items ?? []).map(offer => ({ offer, info: getOfferStatusInfo(offer, query.dataUpdatedAt) }))

  return (
    <section>
      <p><Link to="/provider">← Dashboard</Link></p>
      <h1>My Offers</h1>
      <ProviderDevTools />

      {!isProvider ? (
        <p role="alert">Sign in as a provider to see your offers.</p>
      ) : query.isPending ? (
        <p role="status">Loading your offers…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>{describeLoadError(query.error, 'offers')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>Try again</button>
        </div>
      ) : query.data.total === 0 ? (
        <p>You have not submitted any offers yet.</p>
      ) : (
        <>
          {rows.some(({ info }) => info.shouldRefetch) && (
            <p role="alert">
              Some offers changed since this list loaded.{' '}
              <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>Refresh</button>
            </p>
          )}
          <table>
            <thead>
              <tr><th>Offer</th><th>Service</th><th>Status</th><th>Group</th><th>Raw (offer / post)</th><th>Your price</th><th>Max price</th><th>Client contact</th></tr>
            </thead>
            <tbody>
              {rows.map(({ offer, info }) => (
                <tr key={offer.id}>
                  <td>{offer.id}</td>
                  <td>{offer.post.category.nameEn} — {offer.post.city}, {offer.post.area}</td>
                  <td><strong>{info.label}</strong><br /><small>{info.description}</small></td>
                  <td>{info.group}</td>
                  <td><small>{offer.status} / {offer.post.status}</small></td>
                  <td>{offer.offeredPrice}</td>
                  <td>{offer.post.maxPrice}</td>
                  {/* Data minimisation: contact is shown only on the job page, never in lists. */}
                  <td>{info.canSeeClientContact
                    ? <Link to={`/provider/jobs/${encodeURIComponent(offer.post.id)}`}>On the job page</Link>
                    : 'Hidden'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>{' '}
            Page {page} of {totalPages} ({query.data.total} offers){query.isFetching ? ' — refreshing…' : ''}{' '}
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </p>
          {import.meta.env.DEV && (
            <details>
              <summary>Cached data for this page (what the query stored)</summary>
              <pre>{JSON.stringify(query.data, null, 2)}</pre>
            </details>
          )}
        </>
      )}
    </section>
  )
}
