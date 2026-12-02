import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { useIsMutating, useQuery } from '@tanstack/react-query'
import { appConfig } from '../../../app/config'
import { useSession } from '../../../app/providers/session'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { cancelAndReopenSource, completeAndRateSource, jobSource, offerActionSource, offersSource, paymentSource } from '../clientSources'
import { usePostOffers } from '../offers/offers.queries'
import { useOfferActions } from '../offers/offers.mutations'
import { offerSortKeys, type OfferSort } from '../offers/offers.types'
import { usePaymentHistory } from '../payments/payments.queries'
import { paymentStatusLabels } from '../payments/payments.labels'
import { usePostExpiry } from '../posts/usePostExpiry'
import { CompleteAndRateForm } from '../reviews/CompleteAndRateForm'
import { useCompleteAndRate } from '../reviews/reviews.mutations'
import { CancelAndReopenForm } from './CancelAndReopenForm'
import { JobLifecyclePanel } from './JobLifecyclePanel'
import { useCancelAndReopen } from './jobs.cancel.mutations'
import { jobDetailsOptions } from './jobs.queries'
import { getClientJobActions } from './jobs.rules'

const MockControls = import.meta.env.DEV ? lazy(() => import('../../../mocks/MockControls')) : null
const sortLabels: Record<OfferSort, string> = {
  offered_price: 'Lowest price', avg_rating: 'Highest rating', completed_jobs_count: 'Most completed jobs',
}

export function PostActivity({ postId }: { postId: string }) {
  const session = useSession()
  const owner = session.status === 'authenticated' ? session.user.id : ''
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<OfferSort>()
  const pageSize = 5
  const details = jobDetailsOptions(queryKeys.clientJob(owner, postId), postId, jobSource)
  const post = useQuery({ ...details, enabled: Boolean(owner) })
  usePostExpiry(post.data ? [post.data] : [], post.refetch)
  const offers = usePostOffers({ postId, page, pageSize, sort }, offersSource, post.data?.status === 'open' && !post.data.isExpired)
  const payments = usePaymentHistory(paymentSource)
  const related = [queryKeys.clientPosts(owner), queryKeys.clientPost(owner, postId), queryKeys.postOffers(owner, postId), queryKeys.clientPayments(owner)]
  const actions = useOfferActions(postId, offerActionSource, related)
  const cancellation = useCancelAndReopen(details, cancelAndReopenSource, related)
  const completion = useCompleteAndRate(details, completeAndRateSource, related)
  const pending = useIsMutating({ predicate: mutation => {
    const key = mutation.options.mutationKey
    return key?.[0] === 'client' && key[1] === owner && key.includes(postId)
  } }) > 0
  const canManage = post.data && getClientJobActions(post.data).includes('manageOffers') && !post.isError && !offers.isError
  const history = payments.data?.filter(payment => payment.postId === postId) ?? []
  const held = !payments.isError && !payments.isFetching ? history.filter(payment => payment.status === 'held') : []

  if (!post.data || post.isError) return <section>
    <h2>Post activity</h2>
    <p role={post.isError ? 'alert' : 'status'}>{post.isError ? 'Could not load post activity.' : 'Loading post activity…'}</p>
    {post.isError && <button disabled={post.isFetching} onClick={() => { void post.refetch() }}>Try again</button>}
  </section>

  return <>
    <JobLifecyclePanel post={post.isFetching ? { ...post.data, providerContact: null } : post.data}
      cancelAndReopenForm={<CancelAndReopenForm post={post.data} heldAmount={held.length === 1 ? held[0].amount : undefined}
        isPending={pending || post.isFetching} onSubmit={cancellation.submit} />}
      completeAndRateForm={<CompleteAndRateForm post={post.data} isPending={pending || post.isFetching} onSubmit={completion.submit} />} />
    {actions.error && <p role="alert">Could not confirm the offer decision. Review the current status.</p>}
    {cancellation.error && <p role="alert">{cancellation.error.message}</p>}
    {completion.error && <p role="alert">{completion.error.message}</p>}
    {completion.rating && <p role="status">Rating submitted: {completion.rating} / 5</p>}
    {pending && <p role="status">Updating post…</p>}
    <section>
      <h2>Offers</h2>
      <label>Sort offers <select value={sort ?? ''} onChange={event => {
        setSort(offerSortKeys.find(key => key === event.target.value)); setPage(1)
      }}><option value="">Default order</option>{offerSortKeys.map(key => <option key={key} value={key}>{sortLabels[key]}</option>)}</select></label>
      {offers.isPending && <p role="status">Loading offers…</p>}
      {offers.isError && <><p role="alert">Could not load offers.</p><button disabled={offers.isFetching} onClick={() => { void offers.refetch() }}>Retry offers</button></>}
      {!offers.isError && offers.data?.items.length === 0 && <p>No offers on this page.</p>}
      {!offers.isError && offers.data && <>
        <ul>{offers.data.items.map(offer => <li key={offer.id}>
          {offer.provider.photoUrl && <img src={offer.provider.photoUrl} alt="" width={40} height={40} referrerPolicy="no-referrer" />}
          <Link to={'/client/providers/' + encodeURIComponent(offer.provider.id)}>{offer.provider.displayName}</Link>
          {' · '}Price {offer.offeredPrice} · Rating {offer.provider.completedJobsCount === 0 || !offer.provider.avgRating ? 'Not rated yet' : offer.provider.avgRating} · {offer.provider.completedJobsCount} completed jobs · {offer.status}
          {offer.status === 'pending' && canManage && <>
            {' '}<button disabled={pending || post.isFetching || offers.isFetching} onClick={() => {
              if (window.confirm(`Accept ${offer.provider.displayName}'s offer for ${offer.offeredPrice}?\n\nThis requests a hold of ${offer.offeredPrice} and unlocks contact details after confirmation.\nCancel before departure: 100% refund. After departure: 50% refund and 50% provider payout. Once work starts, cancellation is unavailable.\nRefunds and payouts are processed asynchronously.`)) actions.submit({ offerId: offer.id, action: 'accept' })
            }}>Accept {offer.provider.displayName}</button>
            {' '}<button disabled={pending || post.isFetching || offers.isFetching} onClick={() => actions.submit({ offerId: offer.id, action: 'decline' })}>Decline {offer.provider.displayName}</button>
          </>}
        </li>)}</ul>
        <p>Page {page} of {Math.max(1, Math.ceil(offers.data.total / pageSize))}</p>
        <button disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>{' '}
        <button disabled={page * pageSize >= offers.data.total} onClick={() => setPage(value => value + 1)}>Next</button>
      </>}
    </section>
    {history.length > 0 && <section><h2>Payments for this post</h2><ul>{history.map(payment => <li key={payment.offerId}>
      {payment.amount} · {paymentStatusLabels[payment.status]}{payment.settlementPending && ' · Settlement pending'}
    </li>)}</ul><Link to="/client/payments">View payment history</Link></section>}
    {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls post={post.data} disabled={pending} /></Suspense>}
  </>
}
